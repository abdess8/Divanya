<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'gsheet' => [
        'url' => env('GSHEET_URL', ''),
        'token' => env('GSHEET_TOKEN', ''),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    // Flux lecture seule du fichier « STOCK DIVANYA 2026 » (Apps Script) : stock + PRIX / PRIX FINAL.
    'stock_feed' => [
        'url' => env('STOCK_FEED_URL', 'https://script.google.com/macros/s/AKfycbzUWIV3UpCvONHnzOrThDw7ndYhMLn9MVFlxJ3WBHDG3r8i4h8KbXugoU_LxdZtYRgI/exec'),
    ],

];
