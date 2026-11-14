<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Product;
use App\Models\ProductImport;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Worksheet\MemoryDrawing;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Csv;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class ProductImportWizardTest extends TestCase
{
    use RefreshDatabase;

    private User $directrice;

    private User $commercial;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        $this->directrice = User::query()->findOrFail('usr-1');
        $this->commercial = User::query()->findOrFail('usr-2');
        Storage::fake('local');
    }

    public function test_unauthorized_user_cannot_import(): void
    {
        $this->actingAs($this->commercial)
            ->getJson('/api/products/import/schema')
            ->assertForbidden();

        $this->actingAs($this->commercial)
            ->postJson('/api/products/import', ['items' => []])
            ->assertForbidden();
    }

    public function test_schema_and_template_download(): void
    {
        $this->actingAs($this->directrice);

        $this->getJson('/api/products/import/schema')
            ->assertOk()
            ->assertJsonPath('required.0', 'reference')
            ->assertJsonPath('required.1', 'title')
            ->assertJsonCount(2, 'required')
            ->assertJsonPath('fields.0.key', 'reference')
            ->assertJsonPath('fields.1.key', 'title')
            ->assertJsonPath('fields.2.key', 'selling_price_ht')
            ->assertJsonPath('fields.3.key', 'selling_price_ttc')
            ->assertJsonPath('fields.4.key', 'image');

        $xlsx = $this->get('/api/products/import/template?format=xlsx');
        $xlsx->assertOk();
        $this->assertStringContainsString('spreadsheetml', (string) $xlsx->headers->get('content-type'));

        $csv = $this->get('/api/products/import/template?format=csv');
        $csv->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csv->headers->get('content-type'));
    }

    public function test_valid_xlsx_import_wizard_flow(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('catalog.xlsx', [
            ['Ref', 'Produit', 'Famille', 'Prix HT', 'TVA'],
            ['DIV-NEW-001', 'Canapé Oslo', 'Salon', 12000, 0.2],
            ['DIV-NEW-002', 'Fauteuil Roma', 'Salon', 4500, 0.2],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('totalRows', 2)
            ->json();

        $this->assertNotEmpty($parsed['headers']);
        $this->assertSame('Ref', $parsed['suggestedMapping']['reference']);
        $this->assertSame('Produit', $parsed['suggestedMapping']['title']);

        $mapping = $parsed['suggestedMapping'];
        $preview = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'ignore',
        ])->assertOk()
            ->assertJsonPath('createCount', 2)
            ->assertJsonPath('canImport', true)
            ->json();

        $this->assertCount(2, $preview['preview']);

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'ignore',
        ])->assertOk()
            ->assertJsonPath('createdCount', 2)
            ->assertJsonPath('updatedCount', 0);

        $this->assertDatabaseHas('products', ['reference' => 'DIV-NEW-001', 'title' => 'Canapé Oslo']);
        $this->assertDatabaseHas('product_imports', [
            'id' => $parsed['importId'],
            'status' => ProductImport::STATUS_COMPLETED,
            'created_count' => 2,
        ]);
    }

    public function test_valid_csv_import(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('catalog.csv', [
            ['reference', 'title', 'selling_price_ht'],
            ['DIV-CSV-1', 'Lampe CSV', 800],
        ], 'csv');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 1);
    }

    public function test_invalid_file_type_and_empty_file_and_missing_headers(): void
    {
        $this->actingAs($this->directrice);

        $txt = UploadedFile::fake()->create('notes.txt', 10, 'text/plain');
        $this->post('/api/products/import/parse', ['file' => $txt], ['Accept' => 'application/json'])
            ->assertStatus(422);

        $empty = $this->makeSpreadsheetUpload('empty.xlsx', [['reference', 'title', 'selling_price_ht']], 'xlsx');
        $this->post('/api/products/import/parse', ['file' => $empty], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonFragment(['error' => 'Le fichier ne contient aucune ligne de données.']);

        $noHeaders = $this->makeSpreadsheetUpload('noheaders.xlsx', [[], ['a', 'b']], 'xlsx');
        $this->post('/api/products/import/parse', ['file' => $noHeaders], ['Accept' => 'application/json'])
            ->assertStatus(422);
    }

    public function test_missing_required_mapping_is_rejected(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('map.xlsx', [
            ['Ref', 'Produit', 'Prix HT'],
            ['DIV-MAP-1', 'Table', 1000],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $mapping = $parsed['suggestedMapping'];
        $mapping['title'] = null;

        $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'ignore',
        ])->assertStatus(422);
    }

    public function test_invalid_price_and_vat_and_malformed_row(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('bad.xlsx', [
            ['reference', 'title', 'selling_price_ht', 'vat'],
            ['DIV-BAD-1', 'Prix invalide', 'abc', 0.2],
            ['DIV-BAD-2', 'TVA invalide', 100, 2.5],
            ['DIV-BAD-3', 'OK', 100, 0.2],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])->json();
        $preview = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->json();

        $this->assertSame(1, $preview['createCount']);
        $this->assertGreaterThanOrEqual(2, $preview['errorCount']);
    }

    public function test_duplicate_reference_in_file_and_existing_product_strategies(): void
    {
        $this->actingAs($this->directrice);
        Product::query()->create([
            'id' => 'prod-test-dup',
            'reference' => 'DIV-EXIST-1',
            'title' => 'Existant',
            'category' => 'Salon',
            'description' => '',
            'image' => 'https://example.test/a.jpg',
            'unit' => 'Pièce',
            'selling_price_ht' => 100,
            'vat' => 0.2,
            'selling_price_ttc' => 120,
            'stock_status' => 'En stock',
            'active' => true,
        ]);

        $file = $this->makeSpreadsheetUpload('dup.xlsx', [
            ['reference', 'title', 'selling_price_ht'],
            ['DIV-EXIST-1', 'Mis à jour', 200],
            ['DIV-EXIST-1', 'Doublon fichier', 300],
            ['DIV-NEW-X', 'Nouveau', 400],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])->json();
        $mapping = $parsed['suggestedMapping'];

        $ignore = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->json();
        $this->assertSame(1, $ignore['createCount']);
        $this->assertSame(1, $ignore['skipCount']);
        $this->assertGreaterThanOrEqual(1, $ignore['errorCount']); // in-file duplicate

        $abort = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'abort',
        ])->assertOk()->json();
        $this->assertFalse($abort['canImport']);

        $update = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'update',
        ])->assertOk()->json();
        $this->assertSame(1, $update['updateCount']);

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'update',
        ])->assertOk()->assertJsonPath('updatedCount', 1)->assertJsonPath('createdCount', 1);

        $this->assertDatabaseHas('products', ['reference' => 'DIV-EXIST-1', 'title' => 'Mis à jour', 'selling_price_ht' => 200]);
    }

    public function test_update_strategy_requires_products_update_permission(): void
    {
        $role = Role::query()->create([
            'name' => 'Importateur',
            'slug' => 'importer-test',
            'description' => 'test',
            'status' => 'active',
            'is_system' => false,
        ]);
        $perms = Permission::query()
            ->whereIn('slug', ['products.read', 'products.import', 'products.create'])
            ->pluck('id');
        $role->permissions()->sync($perms);

        $importOnly = User::query()->create([
            'id' => 'usr-import-only',
            'name' => 'Import Only',
            'first_name' => 'Import',
            'last_name' => 'Only',
            'email' => 'import-only@divanya.test',
            'password' => 'password',
            'active' => true,
            'role_id' => $role->id,
        ]);

        Product::query()->create([
            'id' => 'prod-perm',
            'reference' => 'DIV-PERM-1',
            'title' => 'Perm',
            'category' => 'Salon',
            'description' => '',
            'image' => 'https://example.test/a.jpg',
            'unit' => 'Pièce',
            'selling_price_ht' => 100,
            'vat' => 0.2,
            'selling_price_ttc' => 120,
            'stock_status' => 'En stock',
            'active' => true,
        ]);

        $this->actingAs($importOnly);
        $file = $this->makeSpreadsheetUpload('perm.xlsx', [
            ['reference', 'title', 'selling_price_ht'],
            ['DIV-PERM-1', 'Update attempt', 250],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'update',
        ])->assertStatus(422)
            ->assertJsonFragment(['error' => 'Permission products.update requise pour mettre à jour des produits existants.']);
    }

    public function test_legacy_json_import_and_error_report(): void
    {
        $this->actingAs($this->directrice);
        $this->postJson('/api/products/import', [
            'duplicateStrategy' => 'update',
            'items' => [
                ['reference' => 'DIV-LEG-1', 'title' => 'Legacy', 'price_ht' => 1000],
                ['reference' => '', 'title' => 'Erreur', 'price_ht' => 0],
            ],
        ])->assertOk()
            ->assertJsonPath('importedCount', 1)
            ->assertJsonPath('errorsCount', 1);

        $file = $this->makeSpreadsheetUpload('report.xlsx', [
            ['reference', 'title', 'selling_price_ht'],
            ['', 'Sans ref', 10],
        ], 'xlsx');
        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])->json();
        $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk();
        // Force completion with errors via confirm when only invalid rows — should 422
        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertStatus(422);
    }

    public function test_import_with_ttc_only_and_without_price_ht(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('ttc-only.xlsx', [
            ['Reference', 'Title', 'Price TTC', 'Images'],
            ['DIV-TTC-1', 'Produit TTC', 1200, 'https://example.test/product.jpg'],
            ['DIV-FREE-1', 'Sans prix', '', ''],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->assertSame('Reference', $parsed['suggestedMapping']['reference']);
        $this->assertSame('Title', $parsed['suggestedMapping']['title']);
        $this->assertSame('Price TTC', $parsed['suggestedMapping']['selling_price_ttc']);
        $this->assertSame('Images', $parsed['suggestedMapping']['image']);

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 2);

        $this->assertDatabaseHas('products', [
            'reference' => 'DIV-TTC-1',
            'selling_price_ttc' => 1200,
            'image' => 'https://example.test/product.jpg',
        ]);
        $product = Product::query()->where('reference', 'DIV-TTC-1')->first();
        $this->assertNotNull($product);
        $this->assertEqualsWithDelta(1000.0, (float) $product->selling_price_ht, 0.01);

        $this->assertDatabaseHas('products', [
            'reference' => 'DIV-FREE-1',
            'selling_price_ht' => 0,
        ]);
    }

    public function test_import_extracts_embedded_excel_images(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray([
            ['Reference', 'Title', 'Price TTC', 'Images'],
            ['DIV-IMG-1', 'Avec image', 2400, ''],
        ], null, 'A1');

        $this->attachPngDrawing($sheet, 'D2', [201, 162, 39]);

        $path = storage_path('framework/testing/embedded-images.xlsx');
        @mkdir(dirname($path), 0777, true);
        (new Xlsx($spreadsheet))->save($path);

        $file = new UploadedFile(
            $path,
            'embedded-images.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 1);

        $product = Product::query()->where('reference', 'DIV-IMG-1')->first();
        $this->assertNotNull($product);
        $this->assertStringStartsWith('/uploads/products/import/', (string) $product->image);
        $relative = ltrim(str_replace('/uploads/', '', (string) $product->image), '/');
        Storage::disk('public')->assertExists($relative);
    }

    public function test_client_excel_with_embedded_images_maps_correctly(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray([
            ['REFERENCE', 'DESCRIPTION', 'PRIX', 'IMAGES'],
            ['DIV001', 'Canapé A', 8500, ''],
            ['DIV002', 'Canapé B', 9200, ''],
        ], null, 'A1');

        $this->attachPngDrawing($sheet, 'D2', [180, 40, 40]);
        $this->attachPngDrawing($sheet, 'D3', [40, 120, 180]);

        $path = storage_path('framework/testing/client-embedded.xlsx');
        @mkdir(dirname($path), 0777, true);
        (new Xlsx($spreadsheet))->save($path);

        $file = new UploadedFile(
            $path,
            'client-embedded.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('totalRows', 2)
            ->json();

        $this->assertSame('REFERENCE', $parsed['suggestedMapping']['reference']);
        $this->assertSame('DESCRIPTION', $parsed['suggestedMapping']['title']);
        $this->assertSame('DESCRIPTION', $parsed['suggestedMapping']['description']);
        $this->assertSame('PRIX', $parsed['suggestedMapping']['selling_price_ht']);
        $this->assertSame('IMAGES', $parsed['suggestedMapping']['image']);

        $preview = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createCount', 2)->json();

        $this->assertTrue((bool) ($preview['preview'][0]['hasImage'] ?? false));
        $this->assertTrue((bool) ($preview['preview'][1]['hasImage'] ?? false));

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 2);

        $a = Product::query()->where('reference', 'DIV001')->first();
        $b = Product::query()->where('reference', 'DIV002')->first();
        $this->assertNotNull($a);
        $this->assertNotNull($b);
        $this->assertSame('Canapé A', $a->title);
        $this->assertSame('Canapé A', $a->description);
        $this->assertEquals(8500.0, (float) $a->selling_price_ht);
        $this->assertStringStartsWith('/uploads/products/import/', (string) $a->image);
        $this->assertStringStartsWith('/uploads/products/import/', (string) $b->image);
        $this->assertNotSame($a->image, $b->image);
    }

    public function test_embedded_image_associated_by_excel_row_anchor_not_order(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray([
            ['REFERENCE', 'DESCRIPTION', 'PRIX', 'IMAGES'],
            ['DIV-ROW2', 'Produit ligne 2', 1000, ''],
            // rows 3-9 empty
        ], null, 'A1');
        $sheet->setCellValue('A10', 'DIV-ROW10');
        $sheet->setCellValue('B10', 'Produit ligne 10');
        $sheet->setCellValue('C10', 5000);

        // Image only on row 10 — must not attach to row 2
        $this->attachPngDrawing($sheet, 'D10', [10, 200, 10]);

        $path = storage_path('framework/testing/row-anchor.xlsx');
        @mkdir(dirname($path), 0777, true);
        (new Xlsx($spreadsheet))->save($path);

        $file = new UploadedFile(
            $path,
            'row-anchor.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 2);

        $row2 = Product::query()->where('reference', 'DIV-ROW2')->first();
        $row10 = Product::query()->where('reference', 'DIV-ROW10')->first();
        $this->assertNotNull($row2);
        $this->assertNotNull($row10);
        $this->assertStringStartsWith('/uploads/products/import/', (string) $row10->image);
        $this->assertFalse(str_starts_with((string) $row2->image, '/uploads/products/import/'));
    }

    public function test_missing_embedded_image_imports_with_warning(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('no-img.xlsx', [
            ['REFERENCE', 'DESCRIPTION', 'PRIX', 'IMAGES'],
            ['DIV-NOIMG', 'Sans image', 4200, ''],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $preview = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()
            ->assertJsonPath('createCount', 1)
            ->assertJsonPath('canImport', true)
            ->json();

        $this->assertGreaterThanOrEqual(1, $preview['warningCount']);
        $this->assertTrue(
            collect($preview['warnings'])->contains(fn ($w) => str_contains((string) $w, 'No embedded image found'))
        );

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 1);

        $this->assertDatabaseHas('products', ['reference' => 'DIV-NOIMG', 'title' => 'Sans image']);
    }

    public function test_invalid_embedded_image_does_not_crash_import(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray([
            ['REFERENCE', 'DESCRIPTION', 'PRIX', 'IMAGES'],
            ['DIV-OK-1', 'Valide A', 1000, ''],
            ['DIV-BAD-IMG', 'Image invalide', 2000, ''],
            ['DIV-OK-2', 'Valide B', 3000, ''],
        ], null, 'A1');

        $this->attachPngDrawing($sheet, 'D2', [20, 180, 90]);
        $this->attachPngDrawing($sheet, 'D3', [200, 20, 20]);
        $this->attachPngDrawing($sheet, 'D4', [90, 20, 180]);

        $path = storage_path('framework/testing/mixed-images.xlsx');
        @mkdir(dirname($path), 0777, true);
        (new Xlsx($spreadsheet))->save($path);

        // Corrupt the media file anchored to row 3 so extraction reports an invalid image
        // without aborting the rest of the import.
        $zip = new \ZipArchive;
        $this->assertTrue($zip->open($path) === true);
        $mediaName = null;
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $name = $zip->getNameIndex($i);
            if (is_string($name) && str_starts_with($name, 'xl/media/')) {
                // Prefer the second media entry (row 3 drawing) when present
                if ($mediaName === null) {
                    $mediaName = $name;
                } elseif (str_contains($name, '2') || $mediaName !== null) {
                    $mediaName = $name;
                    // keep last matched mid-file — we'll corrupt image2 if naming is sequential
                }
            }
        }
        // Corrupt image2.png specifically when available
        $target = null;
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $name = $zip->getNameIndex($i);
            if ($name === 'xl/media/image2.png' || $name === 'xl/media/image2.jpeg') {
                $target = $name;
                break;
            }
        }
        if ($target === null) {
            $target = $mediaName;
        }
        $this->assertNotNull($target);
        $zip->deleteName($target);
        $zip->addFromString($target, 'not-a-valid-image-payload-xxxxxxxxxxxx');
        $zip->close();

        $file = new UploadedFile(
            $path,
            'mixed-images.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $preview = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()
            ->assertJsonPath('canImport', true)
            ->json();

        $this->assertSame(3, $preview['createCount']);

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 3);

        $this->assertDatabaseHas('products', ['reference' => 'DIV-OK-1']);
        $this->assertDatabaseHas('products', ['reference' => 'DIV-BAD-IMG']);
        $this->assertDatabaseHas('products', ['reference' => 'DIV-OK-2']);
    }

    public function test_full_divanya_template_still_works(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('full-template.xlsx', [
            [
                'reference', 'title', 'category', 'subcategory', 'description', 'unit',
                'price_ht', 'vat', 'price_ttc', 'material', 'color', 'dimensions', 'stock_status', 'image_url',
            ],
            [
                'DIV-FULL-1', 'Canapé Full', 'Salon', 'Canapés', 'Description longue', 'Pièce',
                8000, 0.2, 9600, 'Velours', 'Noir', '200x90', 'En stock', 'https://example.test/full.jpg',
            ],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $mapping = $parsed['suggestedMapping'];
        // Ensure legacy image_url / price_ht aliases resolve
        $this->assertNotNull($mapping['reference']);
        $this->assertNotNull($mapping['title']);
        $this->assertNotNull($mapping['selling_price_ht']);
        $this->assertNotNull($mapping['image']);

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 1);

        $this->assertDatabaseHas('products', [
            'reference' => 'DIV-FULL-1',
            'title' => 'Canapé Full',
            'category' => 'Salon',
            'image' => 'https://example.test/full.jpg',
            'selling_price_ht' => 8000,
        ]);
    }

    public function test_image_url_continues_to_work(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('url-only.xlsx', [
            ['reference', 'title', 'selling_price_ht', 'image_url'],
            ['DIV-URL-1', 'Avec URL', 1500, 'https://example.test/url-product.jpg'],
        ], 'xlsx');

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 1);

        $this->assertDatabaseHas('products', [
            'reference' => 'DIV-URL-1',
            'image' => 'https://example.test/url-product.jpg',
        ]);
    }

    public function test_embedded_image_takes_priority_over_image_url(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray([
            ['reference', 'title', 'selling_price_ht', 'image_url'],
            ['DIV-PRIO-1', 'Priorité embed', 2200, 'https://example.test/should-not-win.jpg'],
        ], null, 'A1');

        $this->attachPngDrawing($sheet, 'D2', [255, 200, 50]);

        $path = storage_path('framework/testing/priority.xlsx');
        @mkdir(dirname($path), 0777, true);
        (new Xlsx($spreadsheet))->save($path);

        $file = new UploadedFile(
            $path,
            'priority.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 1);

        $product = Product::query()->where('reference', 'DIV-PRIO-1')->first();
        $this->assertNotNull($product);
        $this->assertStringStartsWith('/uploads/products/import/', (string) $product->image);
        $this->assertNotSame('https://example.test/should-not-win.jpg', $product->image);
    }

    public function test_miroir_et_lustre_picture_in_cell_images_are_extracted(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);

        $fixture = base_path('tests/Fixtures/miroir-et-lustre.xlsx');
        $this->assertFileExists($fixture);

        $file = new UploadedFile(
            $fixture,
            'miroir et lustre.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->assertSame('reference', $parsed['suggestedMapping']['reference']);
        $this->assertSame('designation', $parsed['suggestedMapping']['title']);
        $this->assertSame('prix', $parsed['suggestedMapping']['selling_price_ht']);
        $this->assertSame('image', $parsed['suggestedMapping']['image']);

        $preview = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()
            ->assertJsonPath('canImport', true)
            ->json();

        $this->assertGreaterThanOrEqual(1, count($preview['preview']));
        $first = $preview['preview'][0];
        $this->assertSame('ILIO120BR', $first['reference']);
        $this->assertTrue((bool) ($first['hasImage'] ?? false), 'ILIO120BR should have a rich-data cell image');
        $this->assertStringStartsWith('/uploads/products/import/', (string) $first['image']);
    }

    public function test_client_picture_in_cell_richdata_images_are_extracted(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);

        $fixture = base_path('tests/Fixtures/liste_table_a_manger.xlsx');
        $this->assertFileExists($fixture);

        $file = new UploadedFile(
            $fixture,
            'LISTE TABLE A MANGER.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->assertSame('REFERENCE', $parsed['suggestedMapping']['reference']);
        $this->assertSame('DESCRIPTION', $parsed['suggestedMapping']['title']);
        $this->assertSame('PRIX', $parsed['suggestedMapping']['selling_price_ht']);
        $this->assertSame('IMAGES', $parsed['suggestedMapping']['image']);

        $preview = $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()
            ->assertJsonPath('canImport', true)
            ->json();

        $this->assertSame(9, $preview['createCount']);
        $this->assertGreaterThanOrEqual(1, count($preview['preview']));
        $first = $preview['preview'][0];
        $this->assertSame('LOVELY240X120FU', $first['reference']);
        $this->assertTrue((bool) ($first['hasImage'] ?? false), 'LOVELY240X120FU should have a rich-data cell image');
        $this->assertStringStartsWith('/uploads/products/import/', (string) $first['image']);

        $this->postJson("/api/products/import/{$parsed['importId']}/confirm", [
            'mapping' => $parsed['suggestedMapping'],
            'duplicateStrategy' => 'ignore',
        ])->assertOk()->assertJsonPath('createdCount', 9);

        $product = Product::query()->where('reference', 'LOVELY240X120FU')->first();
        $this->assertNotNull($product);
        $this->assertStringStartsWith('/uploads/products/import/', (string) $product->image);
        Storage::disk('public')->assertExists(ltrim(str_replace('/uploads/', '', (string) $product->image), '/'));
    }

    public function test_duplicate_column_mapping_rejected(): void
    {
        $this->actingAs($this->directrice);
        $file = $this->makeSpreadsheetUpload('cols.xlsx', [
            ['Ref', 'Produit', 'Prix HT'],
            ['DIV-COL-1', 'Item', 100],
        ], 'xlsx');
        $parsed = $this->post('/api/products/import/parse', ['file' => $file], ['Accept' => 'application/json'])->json();
        $mapping = $parsed['suggestedMapping'];
        $mapping['title'] = $mapping['reference'];

        $this->postJson("/api/products/import/{$parsed['importId']}/preview", [
            'mapping' => $mapping,
            'duplicateStrategy' => 'ignore',
        ])->assertStatus(422);
    }

    /**
     * @param  list<int>  $rgb
     */
    private function attachPngDrawing(Worksheet $sheet, string $coordinates, array $rgb): void
    {
        $gd = imagecreatetruecolor(20, 20);
        $color = imagecolorallocate($gd, $rgb[0], $rgb[1], $rgb[2]);
        imagefilledrectangle($gd, 0, 0, 19, 19, $color);
        $drawing = new MemoryDrawing;
        $drawing->setName('Product');
        $drawing->setImageResource($gd);
        $drawing->setRenderingFunction(MemoryDrawing::RENDERING_PNG);
        $drawing->setMimeType(MemoryDrawing::MIMETYPE_PNG);
        $drawing->setCoordinates($coordinates);
        $drawing->setWorksheet($sheet);
    }

    /**
     * @param  list<list<mixed>>  $rows
     */
    private function makeSpreadsheetUpload(string $filename, array $rows, string $format): UploadedFile
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        foreach ($rows as $r => $cols) {
            foreach ($cols as $c => $value) {
                $sheet->setCellValue([$c + 1, $r + 1], $value);
            }
        }

        $path = storage_path('framework/testing/'.$filename);
        @mkdir(dirname($path), 0777, true);
        if ($format === 'csv') {
            (new Csv($spreadsheet))->save($path);
            $mime = 'text/csv';
        } else {
            (new Xlsx($spreadsheet))->save($path);
            $mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        }

        return new UploadedFile($path, $filename, $mime, null, true);
    }
}
