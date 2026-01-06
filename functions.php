<?php
/**
 * Twenty Twenty-Five functions and definitions.
 *
 * @link https://developer.wordpress.org/themes/basics/theme-functions/
 *
 * @package WordPress
 * @subpackage Twenty_Twenty_Five
 * @since Twenty Twenty-Five 1.0
 */

// Custom endpoint to create a profile post in selected custom post type with status 'pending'
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/create-profile', [
        'methods' => 'POST',
        'callback' => 'custom_create_profile_post',
        'permission_callback' => function () {
            return is_user_logged_in();
        },
    ]);
});

if (!function_exists('custom_create_profile_post')) {
    function custom_create_profile_post($request) {
        $params = $request->get_json_params();
        $type = isset($params['profile_type']) ? sanitize_key($params['profile_type']) : '';
        $allowed_types = ['basic_profile', 'standard_profile', 'premium_profile'];
        if (!in_array($type, $allowed_types, true)) {
            return new WP_Error('invalid_type', 'Invalid profile type', ['status' => 400]);
        }

    $current_user = wp_get_current_user();
    if (!$current_user || $current_user->ID === 0) {
        return new WP_Error('not_logged_in', 'User is not logged in', ['status' => 401]);
    }

    $postarr = [
        'post_type'   => $type,
        'post_title'  => sanitize_text_field($params['company_name'] ?? ''),
        'post_status' => 'pending',
        'post_author' => $current_user->ID,
    ];
    $post_id = wp_insert_post($postarr, true);
    if (is_wp_error($post_id)) {
        return $post_id;
    }

    // Save ACF or meta fields if provided
    if (!empty($params['acf_fields']) && is_array($params['acf_fields'])) {
        foreach ($params['acf_fields'] as $key => $value) {
            update_field($key, $value, $post_id);
        }
    }

    // Optionally save other meta fields
    if (!empty($params['meta']) && is_array($params['meta'])) {
        foreach ($params['meta'] as $key => $value) {
            update_post_meta($post_id, $key, $value);
        }
    }

    return [
        'success' => true,
        'post_id' => $post_id,
        'status' => 'pending',
        'type' => $type
    ];
    }
}

// CORS SETUP
add_action( 'rest_api_init', function() {
    remove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );
    add_filter( 'rest_pre_serve_request', function( $value ) {
        header( 'Access-Control-Allow-Origin: *' ); // Replace * with your Angular app's domain in production
        header( 'Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE' );
        header( 'Access-Control-Allow-Headers: Content-Type, Authorization' );
        header( 'Access-Control-Allow-Credentials: true' );
        return $value;
    });
}, 15 );

// Custom registration setup
add_filter('jwt_auth_whitelist', function ($endpoints) {
    return array_merge($endpoints, [
        '/wp/v2/users/register', '/wp-json/wp/v2/users'
    ]);
});

add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/register', [
        'methods' => 'POST',
        'callback' => 'custom_user_register',
        'permission_callback' => '__return_true',
    ]);
});

// Custom registration logic
if (!function_exists('custom_user_register')) {
    function custom_user_register($request) {
        $username = sanitize_text_field($request['username']);
        $email = sanitize_email($request['email']);
        $password = $request['password'];
    $pib = isset($request['pib']) ? sanitize_text_field($request['pib']) : null;
    $is_physical_person = isset($request['is_physical_person']) && $request['is_physical_person'] == true;

    // Provera da li korisnik već postoji
    if (username_exists($username) || email_exists($email)) {
        return new WP_Error('user_exists', 'Korisnik sa datim emailom ili korisničkim imenom već postoji', ['status' => 400]);
    }

    // Kreiraj korisnika sa odgovarajućom rolom
    $role = $is_physical_person ? 'physical_person' : 'profile_creator';
    $user_id = wp_create_user($username, $password, $email);

    if (is_wp_error($user_id)) {
        return $user_id;
    }

    // Setuj rolu
    $user = new WP_User($user_id);
    $user->set_role($role);

    // Ako postoji PIB, dodaj meta
    if ($pib) {
        update_user_meta($user_id, 'pib', $pib);
    }

    return [
        'success' => true,
        'user_id' => $user_id,
        'role' => $role,
        'message' => $is_physical_person ? 'Registracija fizičkog lica uspešna' : 'Registracija korisnika uspešna'
    ];
    }
}

// add_action('rest_api_init', function () {
//     register_rest_route('custom/v1', '/register', array(
//         'methods' => 'POST',
//         'callback' => 'register_user_custom',
//         'permission_callback' => '__return_true'
//     ));
// });

// Custom password forgot ================================
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/forgot-password', [
        'methods'  => 'POST',
        'callback' => 'custom_forgot_password',
        'permission_callback' => '__return_true',
    ]);
});
// FORGOT PASSWORD FUNCTION
if (!function_exists('custom_forgot_password')) {
    function custom_forgot_password($request) {
        $params = $request->get_json_params();
        $email = sanitize_email($params['email'] ?? '');

    if (!email_exists($email)) {
        return new WP_REST_Response(['message' => 'Korisnik ne postoji'], 404);
    }

    $user = get_user_by('email', $email);
    $reset_key = get_password_reset_key($user);

    if (is_wp_error($reset_key)) {
        error_log("Greška pri generisanju reset ključa: " . $reset_key->get_error_message());
        return new WP_REST_Response(['message' => 'Greška pri resetovanju'], 500);
    }

    if (empty($reset_key) || !is_string($reset_key)) {
        error_log("Reset ključ je prazan ili nije string.");
        return new WP_REST_Response(['message' => 'Greška pri generisanju ključa'], 500);
    }

    $frontend_url = 'http://localhost:4200'; // ZAMENI OVDE URL
    $reset_url = $frontend_url . "/reset-password?key=$reset_key&login=" . rawurlencode($user->user_login);
    error_log("Reset link: $reset_url");

    $subject = 'Zahtev za resetovanje lozinke';

    $message = "Poštovani {$user->user_login},\n\n";
    $message .= "Primili smo zahtev za resetovanje lozinke za Vaš nalog.\n";
    $message .= "Da biste postavili novu lozinku, kliknite na sledeći link:\n\n";
    $message .= "$reset_url\n\n";
    $message .= "Ako niste Vi zatražili resetovanje lozinke, slobodno ignorišite ovu poruku.\n";
    $message .= "Vaš nalog će ostati siguran.\n\n";
    $message .= "Srdačan pozdrav,\n";
    $message .= "Company Profile tim";

    $headers = [
        'Content-Type: text/plain; charset=UTF-8',
        'From: Company Profile <no-reply@featureyourcompany.com/>'
    ];

    $sent = wp_mail($email, $subject, $message, $headers);

    if ($sent) {
        return new WP_REST_Response(['message' => 'Email poslat'], 200);
    } else {
        error_log("Neuspešno slanje emaila za: $email");
        error_log("Subject: $subject");
        error_log("Message: $message");
        error_log("Headers: " . print_r($headers, true));
        return new WP_REST_Response(['message' => 'Nije moguće poslati email'], 500);
    }
    }
}

// Custom password reset ====================================
add_action('rest_api_init', function () {
  register_rest_route('custom/v1', '/reset-password', array(
    'methods'  => 'POST',
    'callback' => 'custom_reset_password',
    'permission_callback' => '__return_true',
    'args' => array(
      'login' => array('required' => true),
      'key' => array('required' => true),
      'new_password' => array('required' => true),
    ),
  ));
});

// RESTET PASSWORD FUNCTION
if (!function_exists('custom_reset_password')) {
    function custom_reset_password($data) {
      $login = sanitize_user($data['login']);
      $key = sanitize_text_field($data['key']);
  $new_password = $data['new_password'];

  $user = get_user_by('login', $login);
  if (!$user) {
    return new WP_Error('invalid_user', 'Korisnik ne postoji.', array('status' => 404));
  }

  $check = check_password_reset_key($key, $login);
  if (is_wp_error($check)) {
    return new WP_Error('invalid_key', 'Reset ključ nije validan ili je istekao.', array('status' => 400));
  }

  // SET NEW PASSWORD
  reset_password($user, $new_password);

  return ['message' => 'Lozinka je uspešno promenjena.'];
    }
}

// TOKEN TIME LIMIT
add_filter('jwt_auth_expire', function($expire) {
    return time() + (30 * 60); // 30 minuta
});

// Allow ACF in REST API ================================
add_filter('acf/rest_api/field_settings/show_in_rest', '__return_true');

// CPT Basic Profile + ACF
function register_basic_profile_post_type(): void {
    register_post_type('basic_profile', [
        'labels' => [
            'name' => 'Basic Profile',
            'singular_name' => 'Basic Profile'
        ],
        'public' => true,
        'has_archive' => true,
        'rewrite' => ['slug' => 'basic_profile'],
        'show_in_rest' => true,
        'supports' => ['title', 'thumbnail'],
// 		'capability_type' => 'basic_profile',
		'menu_position' => 5,
        'map_meta_cap' => true,
		'menu_icon' => 'dashicons-id',
    ]);
}
add_action('init', 'register_basic_profile_post_type');

// CPT Standard Profile + ACF
function register_standard_profile_post_type(): void {
    register_post_type('standard_profile', [
        'labels' => [
            'name' => 'Standard Profile',
            'singular_name' => 'Standard Profile'
        ],
        'public' => true,
        'has_archive' => true,
        'rewrite' => ['slug' => 'standard_profile'],
        'show_in_rest' => true,
        'supports' => ['title', 'thumbnail'],
// 		'capability_type' => 'standard_profile',
        'menu_position' => 6,
        'map_meta_cap' => true,
		'menu_icon' => 'dashicons-id',
    ]);
}
add_action('init', 'register_standard_profile_post_type');

// CPT Premium Profile + ACF
function register_premium_profile_post_type(): void {
    register_post_type('premium_profile', [
        'labels' => [
            'name' => 'Premium Profile',
            'singular_name' => 'Premium Profile'
        ],
        'public' => true,
        'has_archive' => true,
        'rewrite' => ['slug' => 'premium_profile'],
        'show_in_rest' => true,
        'supports' => ['title', 'thumbnail'],
// 		'capability_type' => 'premium_profile',
        'menu_position' => 7,
        'map_meta_cap' => true,
		'menu_icon' => 'dashicons-id',
    ]);
}
add_action('init', 'register_premium_profile_post_type');

add_role('profile_creator', 'Profile Creator', [
    'read' => true,
    'upload_files' => true,

    // Za custom post type: basic_profile
    'edit_basic_profile' => true,
    'edit_basic_profiles' => true,
    'publish_basic_profiles' => true,
    'delete_basic_profiles' => true,
    'delete_basic_profile' => true,
    'read_basic_profile' => true,

    // Za standard_profile
    'edit_standard_profile' => true,
    'edit_standard_profiles' => true,
    'publish_standard_profiles' => true,
    'delete_standard_profiles' => true,
    'delete_standard_profile' => true,
    'read_standard_profile' => true,

    // Za premium_profile
    'edit_premium_profile' => true,
    'edit_premium_profiles' => true,
    'publish_premium_profiles' => true,
    'delete_premium_profiles' => true,
    'delete_premium_profile' => true,
    'read_premium_profile' => true,
]);

function add_physical_person_role(): void {
    add_role(
        'physical_person',
        'Fizičko lice',
        array(
            'read' => true,
            'edit_posts' => false,
            'delete_posts' => false,
        )
    );
}
add_action('init', 'add_physical_person_role');

function get_company_data($request) {
    $company_id = $request['id'];
    $current_user_id = get_current_user_id();
    
    $fields = array(
        'phone' => get_field('phone', $company_id),
        'email' => get_field('email', $company_id),
        'company_name' => get_the_title($company_id)
    );

    if (user_can($current_user_id, 'physical_person')) {
        return $fields; // samo osnovni podaci
    }
}

///////////////////////////////

add_filter('wp_mail_from', function($from) {
    return 'no-reply@companyprofile.online';  // prilagodi svojoj domeni
});

add_filter('wp_mail_from_name', function($name) {
    return 'Company Profile';
});

// Redirect after successful payment - PMS Not using for now
// add_action( 'pms_payment_successful', 'custom_pms_redirect_after_payment', 10, 1 );

// function custom_pms_redirect_after_payment( $payment_id ) {
//     // Get current user
//     $user_id = get_current_user_id();
//     if ( ! $user_id ) return;

//     // Get subscription plan
//     $subscription = pms_get_member_subscription_plan( $user_id );
//     if ( ! $subscription ) return;

//     // Set custom redirect URL (Angular app endpoint)
//     $redirect_url = 'http://localhost:4200/profile-complete';

//     // Use JS redirect (PMS does not allow PHP header redirect directly here)
//     echo '<script>window.location.href = "' . esc_url( $redirect_url ) . '";</script>';
//     exit;
// }


// Check roles before create profile
add_filter('rest_pre_insert_user', function($prepared, $request) {
    $user = wp_get_current_user();
    if (in_array('physical_person', $user->roles)) {
        return new WP_Error('rest_cannot_create', __('Fizička lica ne mogu kreirati profile!'), ['status' => 403]);
    }
    return $prepared;
}, 10, 2);

add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/me', [
        'methods' => 'GET',
        'callback' => function () {
            $user = wp_get_current_user();
            if (!$user || $user->ID === 0) {
                return new WP_Error('not_logged_in', 'User is not logged in', ['status' => 401]);
            }

            return [
                'id' => $user->ID,
                'username' => $user->user_login,
                'email' => $user->user_email,
                'roles' => $user->roles,
            ];
        },
        'permission_callback' => function () {
            return is_user_logged_in();
        }
    ]);
});

// Custom endpoint to get all companies from all profile types
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/companies', [
        'methods' => 'GET',
        'callback' => 'custom_get_all_companies',
        'permission_callback' => '__return_true',
    ]);
});

if (!function_exists('custom_get_all_companies')) {
    function custom_get_all_companies($request) {
        $types = ['basic_profile', 'standard_profile', 'premium_profile'];
        $args = [
        'post_type' => $types,
        'post_status' => 'publish',
        'posts_per_page' => 100,
        'orderby' => 'date',
        'order' => 'DESC',
    ];
    $query = new WP_Query($args);
    $results = [];
    foreach ($query->posts as $post) {
        $acf_fields = function_exists('get_fields') ? get_fields($post->ID) : [];
        
        $title = get_the_title($post->ID);
        
        $results[] = [
            'id' => $post->ID,
            'post_type' => $post->post_type,
            'title' => [
                'rendered' => $title
            ],
            'name' => $title, // Add fallback name field
            'author' => get_the_author_meta('display_name', $post->post_author),
            'acf' => $acf_fields,
            'thumbnail' => get_the_post_thumbnail_url($post->ID, 'medium'),
            'date' => $post->post_date,
        ];
    }
    return $results;
    }
}

// Custom endpoint to get a specific company profile by ID
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/company/(?P<id>\d+)', [
        'methods' => 'GET',
        'callback' => 'custom_get_company_by_id',
        'permission_callback' => '__return_true',
        'args' => [
            'id' => [
                'validate_callback' => function($param, $request, $key) {
                    return is_numeric($param);
                }
            ],
        ],
    ]);
});

if (!function_exists('custom_get_company_by_id')) {
    function custom_get_company_by_id($request) {
        $company_id = $request['id'];
        $types = ['basic_profile', 'standard_profile', 'premium_profile'];
    
    $post = get_post($company_id);
    
    // Check if post exists and is one of our company types
    if (!$post || !in_array($post->post_type, $types) || $post->post_status !== 'publish') {
        return new WP_Error('company_not_found', 'Company not found', ['status' => 404]);
    }
    
    $acf_fields = function_exists('get_fields') ? get_fields($company_id) : [];
    $title = get_the_title($company_id);
    
    // Get cover image
    $cover_image_url = '';
    if (isset($acf_fields['cover_image']) && $acf_fields['cover_image']) {
        $cover_image_url = wp_get_attachment_url($acf_fields['cover_image']);
    }
    
    // Get company logo
    $logo_url = '';
    if (isset($acf_fields['company_logo']) && $acf_fields['company_logo']) {
        $logo_url = wp_get_attachment_url($acf_fields['company_logo']);
    }
    
    // Get gallery photos from post meta
    $gallery_photos_ids = get_post_meta($company_id, '_gallery_photos', true) ?: array();
    $gallery_photos_formatted = [];
    
    if (is_array($gallery_photos_ids) && !empty($gallery_photos_ids)) {
        foreach ($gallery_photos_ids as $photo_id) {
            if (is_numeric($photo_id)) {
                $photo_url = wp_get_attachment_image_url($photo_id, 'full');
                $photo_alt = get_post_meta($photo_id, '_wp_attachment_image_alt', true);
                if ($photo_url) {
                    $gallery_photos_formatted[] = [
                        'id' => $photo_id,
                        'url' => $photo_url,
                        'alt' => $photo_alt ?: 'Gallery Image',
                        'thumbnail' => wp_get_attachment_image_url($photo_id, 'medium')
                    ];
                }
            }
        }
    }
    
    // Add gallery_photos to ACF fields array for consistency
    $acf_fields['gallery_photos'] = $gallery_photos_formatted;
    
    $result = [
        'id' => $post->ID,
        'post_type' => $post->post_type,
        'title' => [
            'rendered' => $title
        ],
        'name' => $title,
        'content' => [
            'rendered' => apply_filters('the_content', $post->post_content)
        ],
        'author' => get_the_author_meta('display_name', $post->post_author),
        'author_id' => $post->post_author,
        'acf' => $acf_fields,
        'thumbnail' => get_the_post_thumbnail_url($company_id, 'medium'),
        'cover_image' => $cover_image_url,
        'logo' => $logo_url,
        'date' => $post->post_date,
        'modified' => $post->post_modified,
    ];
    
    return $result;
    }
}

// Custom endpoint to get user's own profiles (requires authentication)
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/user-profiles', [
        'methods' => 'GET',
        'callback' => 'custom_get_user_profiles',
        'permission_callback' => function () {
            return is_user_logged_in();
        }
    ]);
});

if (!function_exists('custom_get_user_profiles')) {
    function custom_get_user_profiles($request) {
        $current_user_id = get_current_user_id();
        $types = ['basic_profile', 'standard_profile', 'premium_profile'];
    
    $args = [
        'post_type' => $types,
        'post_status' => ['publish', 'pending', 'draft'],
        'author' => $current_user_id,
        'posts_per_page' => -1,
        'orderby' => 'date',
        'order' => 'DESC',
    ];
    
    $query = new WP_Query($args);
    $results = [];
    
    foreach ($query->posts as $post) {
        $acf_fields = function_exists('get_fields') ? get_fields($post->ID) : [];
        $title = get_the_title($post->ID);
        
        // Get cover image
        $cover_image_url = '';
        if (isset($acf_fields['cover_image']) && $acf_fields['cover_image']) {
            $cover_image_url = wp_get_attachment_url($acf_fields['cover_image']);
        }
        
        // Get company logo
        $logo_url = '';
        if (isset($acf_fields['company_logo']) && $acf_fields['company_logo']) {
            $logo_url = wp_get_attachment_url($acf_fields['company_logo']);
        }
        
        // Get gallery photos from post meta
        $gallery_photos_ids = get_post_meta($post->ID, '_gallery_photos', true) ?: array();
        $gallery_photos_formatted = [];
        
        if (is_array($gallery_photos_ids) && !empty($gallery_photos_ids)) {
            foreach ($gallery_photos_ids as $photo_id) {
                if (is_numeric($photo_id)) {
                    $photo_url = wp_get_attachment_image_url($photo_id, 'full');
                    $photo_alt = get_post_meta($photo_id, '_wp_attachment_image_alt', true);
                    if ($photo_url) {
                        $gallery_photos_formatted[] = [
                            'id' => $photo_id,
                            'url' => $photo_url,
                            'alt' => $photo_alt ?: 'Gallery Image',
                            'thumbnail' => wp_get_attachment_image_url($photo_id, 'medium')
                        ];
                    }
                }
            }
        }
        
        // Add gallery_photos to ACF fields array for consistency
        $acf_fields['gallery_photos'] = $gallery_photos_formatted;
        
        $results[] = [
            'id' => $post->ID,
            'post_type' => $post->post_type,
            'status' => $post->post_status,
            'title' => [
                'rendered' => $title
            ],
            'name' => $title,
            'content' => [
                'rendered' => apply_filters('the_content', $post->post_content)
            ],
            'acf' => $acf_fields,
            'thumbnail' => get_the_post_thumbnail_url($post->ID, 'medium'),
            'cover_image' => $cover_image_url,
            'logo' => $logo_url,
            'date' => $post->post_date,
            'modified' => $post->post_modified,
        ];
    }
    
    return $results;
    }
}

// Custom endpoint for cooperation requests
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/cooperation-request', [
        'methods' => 'POST',
        'callback' => 'custom_send_cooperation_request',
        'permission_callback' => function () {
            return is_user_logged_in();
        }
    ]);
});

if (!function_exists('custom_send_cooperation_request')) {
    function custom_send_cooperation_request($request) {
        $params = $request->get_json_params();
        $current_user = wp_get_current_user();
        
        // Check if current user is not a physical person
        if (in_array('physical_person', $current_user->roles)) {
            return new WP_Error('not_allowed', 'Physical persons cannot send cooperation requests', ['status' => 403]);
        }
        
        // Validate required parameters
        $company_id = isset($params['company_id']) ? intval($params['company_id']) : 0;
        if (!$company_id) {
            return new WP_Error('missing_company_id', 'Company ID is required', ['status' => 400]);
        }
        
        // Get the target company
        $company_post = get_post($company_id);
        if (!$company_post) {
            return new WP_Error('company_not_found', 'Company not found', ['status' => 404]);
        }
        
        // Get company owner
        $company_owner = get_user_by('ID', $company_post->post_author);
        if (!$company_owner) {
            return new WP_Error('owner_not_found', 'Company owner not found', ['status' => 404]);
        }
        
        // Get current user's company data (they must have a company to send requests)
        $user_companies = get_posts([
            'post_type' => ['basic_profile', 'standard_profile', 'premium_profile'],
            'author' => $current_user->ID,
            'post_status' => 'publish',
            'posts_per_page' => 1
        ]);
        
        if (empty($user_companies)) {
            return new WP_Error('no_company', 'You must have a published company profile to send cooperation requests', ['status' => 403]);
        }
        
        $sender_company = $user_companies[0];
        $sender_acf = function_exists('get_fields') ? get_fields($sender_company->ID) : [];
        $target_acf = function_exists('get_fields') ? get_fields($company_id) : [];
        
        // Prepare email content with safe defaults
        $sender_name = !empty($sender_acf['company_first_name']) ? $sender_acf['company_first_name'] : $current_user->first_name;
        $sender_surname = !empty($sender_acf['company_last_name']) ? $sender_acf['company_last_name'] : $current_user->last_name;
        $sender_email = !empty($sender_acf['company_email']) ? $sender_acf['company_email'] : $current_user->user_email;
        $sender_phone = !empty($sender_acf['company_phone']) ? $sender_acf['company_phone'] : '';
        $sender_business_category = !empty($sender_acf['company_category']) ? $sender_acf['company_category'] : '';
        $sender_company_name = get_the_title($sender_company->ID);
        $target_company_name = get_the_title($company_id);
        
        // Log debug info
        error_log("Cooperation Request Debug:");
        error_log("Sender: {$sender_name} {$sender_surname} ({$sender_email})");
        error_log("Sender Company: {$sender_company_name} (ID: {$sender_company->ID})");
        error_log("Target Company: {$target_company_name} (ID: {$company_id})");
        error_log("Owner Email: {$company_owner->user_email}");
        
        $current_datetime = current_time('mysql');
        $formatted_datetime = date_i18n('d.m.Y, H:i', strtotime($current_datetime));
        
        $subject = 'Nova molba za saradnju - ' . $sender_company_name;
        
        // Plain text version
        $message = "Poštovani,\n\n";
        $message .= "Kompanija {$sender_company_name} želi da uspostavi saradnju sa vašom kompanijom '{$target_company_name}'.\n\n";
        $message .= "Kontakt podaci:\n\n";
        // $message .= "Ime i prezime: {$sender_name} {$sender_surname}\n";
        $message .= "Email: {$sender_email}\n";
        if ($sender_phone) {
            $message .= "Telefon: {$sender_phone}\n";
        }
        $message .= "Kompanija: {$sender_company_name}\n";
        if ($sender_business_category) {
            $message .= "Delatnost: {$sender_business_category}\n";
        }
        $message .= "\n";
        
        if (!empty($sender_acf['company_about'])) {
            $message .= "O kompaniji:\n" . strip_tags($sender_acf['company_about']) . "\n\n";
        }
        if (!empty($sender_acf['company_offers'])) {
            $message .= "Ponuda:\n" . strip_tags($sender_acf['company_offers']) . "\n\n";
        }
        if (!empty($sender_acf['company_buying'])) {
            $message .= "Potrebe:\n" . strip_tags($sender_acf['company_buying']) . "\n\n";
        }
        if (!empty($sender_acf['company_website2'])) {
            $message .= "Website: " . $sender_acf['company_website2'] . "\n\n";
        }
        
        $message .= "Možete odgovoriti direktno na ovaj email ili kontaktirati {$sender_name} na {$sender_email}\n\n";
        $message .= "Poslato: {$formatted_datetime}\n\n";
        $message .= "Pozdrav,\nCompany Profile\nhttps://companyprofile.online";
        
        // HTML version - spam filters prefer multipart emails
        $html_message = "<html><body style='font-family: Arial, sans-serif; line-height: 1.6; color: #333;'>";
        $html_message .= "<p>Poštovani,</p>";
        $html_message .= "<p>Kompanija <strong>{$sender_company_name}</strong> želi da uspostavi saradnju sa vašom kompanijom <strong>'{$target_company_name}'</strong>.</p>";
        $html_message .= "<h3 style='color: #2c5282; margin-top: 20px;'>Kontakt podaci:</h3>";
        $html_message .= "<ul style='list-style: none; padding: 0;'>";
        $html_message .= "<li><strong>Ime i prezime:</strong> {$sender_name} {$sender_surname}</li>";
        $html_message .= "<li><strong>Email:</strong> <a href='mailto:{$sender_email}'>{$sender_email}</a></li>";
        if ($sender_phone) {
            $html_message .= "<li><strong>Telefon:</strong> {$sender_phone}</li>";
        }
        $html_message .= "<li><strong>Kompanija:</strong> {$sender_company_name}</li>";
        if ($sender_business_category) {
            $html_message .= "<li><strong>Delatnost:</strong> {$sender_business_category}</li>";
        }
        $html_message .= "</ul>";
        
        if (!empty($sender_acf['company_about'])) {
            $html_message .= "<h3 style='color: #2c5282; margin-top: 20px;'>O kompaniji:</h3>";
            $html_message .= "<p>" . nl2br(strip_tags($sender_acf['company_about'])) . "</p>";
        }
        if (!empty($sender_acf['company_offers'])) {
            $html_message .= "<h3 style='color: #2c5282; margin-top: 20px;'>Ponuda:</h3>";
            $html_message .= "<p>" . nl2br(strip_tags($sender_acf['company_offers'])) . "</p>";
        }
        if (!empty($sender_acf['company_buying'])) {
            $html_message .= "<h3 style='color: #2c5282; margin-top: 20px;'>Potrebe:</h3>";
            $html_message .= "<p>" . nl2br(strip_tags($sender_acf['company_buying'])) . "</p>";
        }
        if (!empty($sender_acf['company_website2'])) {
            $html_message .= "<p><strong>Website:</strong> <a href='{$sender_acf['company_website2']}'>{$sender_acf['company_website2']}</a></p>";
        }
        
        $html_message .= "<p style='margin-top: 20px;'>Možete odgovoriti direktno na ovaj email ili kontaktirati {$sender_name} na <a href='mailto:{$sender_email}'>{$sender_email}</a></p>";
        $html_message .= "<p style='font-size: 12px; color: #666; margin-top: 30px;'>Poslato: {$formatted_datetime}</p>";
        $html_message .= "<p style='margin-top: 20px;'>Pozdrav,<br><strong>Company Profile</strong><br><a href='https://companyprofile.online'>https://companyprofile.online</a></p>";
        $html_message .= "</body></html>";
        
        // Create boundary for multipart email
        $boundary = md5(time());
        
        // Build multipart message
        $multipart_message = "This is a multi-part message in MIME format.\n\n";
        $multipart_message .= "--{$boundary}\n";
        $multipart_message .= "Content-Type: text/plain; charset=UTF-8\n";
        $multipart_message .= "Content-Transfer-Encoding: 7bit\n\n";
        $multipart_message .= $message . "\n\n";
        $multipart_message .= "--{$boundary}\n";
        $multipart_message .= "Content-Type: text/html; charset=UTF-8\n";
        $multipart_message .= "Content-Transfer-Encoding: 7bit\n\n";
        $multipart_message .= $html_message . "\n\n";
        $multipart_message .= "--{$boundary}--";
        
        // Validate email addresses
        if (empty($company_owner->user_email) || !is_email($company_owner->user_email)) {
            error_log("VALIDATION ERROR: Invalid owner email: " . $company_owner->user_email);
            return new WP_Error('invalid_owner_email', 'Vlasnik kompanije nema validnu email adresu. Kontaktirajte podršku.', ['status' => 400]);
        }
        
        if (empty($sender_email) || !is_email($sender_email)) {
            error_log("VALIDATION ERROR: Invalid sender email: " . $sender_email);
            return new WP_Error('invalid_sender_email', 'Vaša email adresa nije validna. Ažurirajte profil sa pravom email adresom.', ['status' => 400]);
        }
        
        // Check if email domain exists (not @test.com etc)
        $sender_domain = substr(strrchr($sender_email, "@"), 1);
        $owner_domain = substr(strrchr($company_owner->user_email, "@"), 1);
        
        // List of fake/test domains that should be blocked
        $blocked_domains = ['test.com', 'testemail.com', 'example.com', 'localhost', 'test.test'];
        
        if (in_array(strtolower($sender_domain), $blocked_domains)) {
            error_log("VALIDATION ERROR: Test email domain detected: {$sender_email}");
            return new WP_Error('test_email', 'Vaša email adresa (' . $sender_email . ') koristi test domen koji ne postoji. SMTP serveri blokiraju ovakve emailove kao SPAM. Molimo ažurirajte profil kompanije sa pravom email adresom (Gmail, Outlook, Yahoo, itd).', ['status' => 400]);
        }
        
        if (in_array(strtolower($owner_domain), $blocked_domains)) {
            error_log("VALIDATION ERROR: Owner has test email domain: {$company_owner->user_email}");
            return new WP_Error('owner_test_email', 'Vlasnik ciljne kompanije ima test email adresu (' . $company_owner->user_email . '). Email ne može biti poslat.', ['status' => 400]);
        }
        
        $headers = [
            "MIME-Version: 1.0",
            "Content-Type: multipart/alternative; boundary=\"{$boundary}\"",
            'From: company-profile@featureyourcompany.com',
            'Reply-To: ' . $sender_email
        ];
        
        // Log email details before sending
        error_log("=== PREPARING TO SEND COOPERATION REQUEST EMAIL ===");
        error_log("To: {$company_owner->user_email}");
        error_log("From: company-profile@featureyourcompany.com");
        error_log("Reply-To: {$sender_email}");
        error_log("Subject: {$subject}");
        error_log("Sender Domain: {$sender_domain}");
        error_log("Owner Domain: {$owner_domain}");
        
        // Check if WP Mail SMTP is active
        if (class_exists('WPMailSMTP\Core')) {
            error_log("WP Mail SMTP plugin is ACTIVE");
        } else {
            error_log("WARNING: WP Mail SMTP plugin is NOT active - using default PHP mail()");
        }
        
        // Send email
        $sent = wp_mail($company_owner->user_email, $subject, $multipart_message, $headers);
        
        // Log the result with detailed info
        if ($sent) {
            error_log("=== SUCCESS: Cooperation request email SENT ===");
            error_log("From: {$sender_email} ({$sender_company_name})");
            error_log("To: {$company_owner->user_email} ({$target_company_name})");
            error_log("Company ID: {$company_id}");
            error_log("Timestamp: {$formatted_datetime}");
        } else {
            error_log("=== FAILED: wp_mail returned FALSE ===");
            error_log("Attempted to send from {$sender_email} to {$company_owner->user_email}");
            
            // Check if PHPMailer has any errors
            global $phpmailer;
            if (isset($phpmailer) && is_object($phpmailer)) {
                error_log("PHPMailer Error Info: " . $phpmailer->ErrorInfo);
                if (!empty($phpmailer->ErrorInfo)) {
                    return new WP_Error('phpmailer_error', 'Email greška: ' . $phpmailer->ErrorInfo, ['status' => 500]);
                }
            }
            
            // Check for common issues
            error_log("Checking common issues:");
            error_log("- PHP mail() function available: " . (function_exists('mail') ? 'YES' : 'NO'));
            error_log("- WP Mail SMTP active: " . (class_exists('WPMailSMTP\Core') ? 'YES' : 'NO'));
            
            // Return detailed error message
            $error_details = "Email servisi nisu pravilno konfigurisani.";
            if (!class_exists('WPMailSMTP\Core')) {
                $error_details = "WP Mail SMTP plugin nije aktivan. Kontaktirajte administratora.";
            } else if (!function_exists('mail')) {
                $error_details = "Server nema podršku za slanje emailova. Kontaktirajte hosting provajdera.";
            }
            
            return new WP_Error('email_failed', $error_details, ['status' => 500]);
        }
        
        if ($sent) {
            return [
                'success' => true,
                'message' => 'Cooperation request sent successfully',
                'sent_to' => $company_owner->user_email,
                'sent_at' => $formatted_datetime
            ];
        } else {
            error_log("Unexpected state: wp_mail returned false but no error was caught");
            return new WP_Error('email_failed', 'Neuspešno slanje emaila. Pokušajte ponovo kasnije.', ['status' => 500]);
        }
    }
}

// Add REST API endpoint for sending contact messages to companies
add_action('rest_api_init', function () {
    register_rest_route('custom/v1', '/send-contact-message', [
        'methods' => 'POST',
        'callback' => 'custom_send_contact_message',
        'permission_callback' => function () {
            return is_user_logged_in();
        },
    ]);
});

if (!function_exists('custom_send_contact_message')) {
    function custom_send_contact_message($request) {
        $params = $request->get_json_params();
        
        // Validate required parameters
        $company_id = isset($params['company_id']) ? intval($params['company_id']) : 0;
        $sender_name = isset($params['sender_name']) ? sanitize_text_field($params['sender_name']) : '';
        $sender_email = isset($params['sender_email']) ? sanitize_email($params['sender_email']) : '';
        $sender_phone = isset($params['sender_phone']) ? sanitize_text_field($params['sender_phone']) : '';
        $contact_date = isset($params['contact_date']) ? sanitize_text_field($params['contact_date']) : '';
        $message_text = isset($params['message']) ? sanitize_textarea_field($params['message']) : '';
        
        // Validation
        if (empty($company_id)) {
            return new WP_Error('missing_company', 'Company ID is required', ['status' => 400]);
        }
        
        if (strlen($sender_name) < 3) {
            return new WP_Error('invalid_name', 'Name must be at least 3 characters', ['status' => 400]);
        }
        
        if (empty($sender_email) || !is_email($sender_email)) {
            return new WP_Error('invalid_email', 'Valid email is required', ['status' => 400]);
        }
        
        if (empty($sender_phone) || !preg_match('/^[0-9+\-\s\(\)]+$/', $sender_phone)) {
            return new WP_Error('invalid_phone', 'Valid phone number is required', ['status' => 400]);
        }
        
        if (empty($contact_date)) {
            return new WP_Error('invalid_date', 'Contact date is required', ['status' => 400]);
        }
        
        // Validate date is not in the past
        $contact_timestamp = strtotime($contact_date);
        $current_timestamp = current_time('timestamp');
        
        if ($contact_timestamp < $current_timestamp) {
            return new WP_Error('past_date', 'Contact date cannot be in the past', ['status' => 400]);
        }
        
        if (empty($message_text)) {
            return new WP_Error('empty_message', 'Message cannot be empty', ['status' => 400]);
        }
        
        if (strlen($message_text) > 500) {
            return new WP_Error('message_too_long', 'Message cannot exceed 500 characters', ['status' => 400]);
        }

        $company = get_post($company_id);
        $allowed_types = ['basic_profile', 'standard_profile', 'premium_profile'];
        if (!$company || !in_array($company->post_type, $allowed_types)) {
            return new WP_Error('company_not_found', 'Company not found', ['status' => 404]);
        }

        $company_acf = get_fields($company_id);
        $company_email = $company_acf['company_email'] ?? '';
        
        if (empty($company_email)) {
            return new WP_Error('no_company_email', 'Company email not available', ['status' => 400]);
        }
        
        // Get current user info
        $current_user = wp_get_current_user();
        $user_roles = $current_user->roles;
        
        // Check if user can send messages (registered users only)
        if (!$current_user || $current_user->ID === 0) {
            return new WP_Error('not_logged_in', 'You must be logged in to send messages', ['status' => 401]);
        }
        
        // Get sender details
        $sender_acf = [];
        $sender_posts = get_posts([
            'post_type' => 'basic_profile',
            'author' => $current_user->ID,
            'post_status' => 'publish',
            'numberposts' => 1
        ]);
        
        if (!empty($sender_posts)) {
            $sender_acf = get_fields($sender_posts[0]->ID);
        }
        
        // Prepare email content
        $subject = "Nova poruka od: " . $sender_name;
        
        $message = "Imate novu poruku od: " . $sender_name . "\n\n";
        $message .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
        $message .= "DETALJI POŠALJILOCA:\n";
        $message .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
        $message .= "Ime: " . $sender_name . "\n";
        $message .= "Email: " . $sender_email . "\n";
        $message .= "Telefon: " . $sender_phone . "\n";
        $message .= "Preferirani datum kontakta: " . date('d.m.Y H:i', $contact_timestamp) . "\n";
        
        // Add company info if sender has a company profile
        if (!empty($sender_acf)) {
            $message .= "\nKOMPANIJA POŠALJILOCA:\n";
            $message .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
            if ($sender_acf['company_name']) {
                $message .= "Naziv: " . $sender_acf['company_name'] . "\n";
            }
            if ($sender_acf['company_address']) {
                $message .= "Adresa: " . $sender_acf['company_address'] . "\n";
            }
            if ($sender_acf['company_phone']) {
                $message .= "Telefon: " . $sender_acf['company_phone'] . "\n";
            }
            if ($sender_acf['company_pib']) {
                $message .= "PIB: " . $sender_acf['company_pib'] . "\n";
            }
        } else {
            $message .= "\nTip korisnika: " . (in_array('physical_person', $user_roles) ? 'Fizičko lice' : 'Registrovani korisnik') . "\n";
        }
        
        $message .= "\nPORUKA:\n";
        $message .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
        $message .= $message_text . "\n\n";
        
        $message .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
        $message .= "Možete odgovoriti direktno na ovaj email ili kontaktirati pošaljioca putem gore navedenih informacija.\n\n";
        $message .= "Srdačan pozdrav,\n";
        $message .= "Tim Company Profile-a\n";
        $message .= "https://companyprofile.online";
        
        $headers = [
            'Content-Type: text/plain; charset=UTF-8',
            'From: Company Profile <no-reply@companyprofile.online>',
            'Reply-To: ' . $sender_email
        ];
        
        // Send email
        $sent = wp_mail($company_email, $subject, $message, $headers);
        
        if ($sent) {
            // Log the message (optional)
            error_log("Contact message sent from {$sender_email} to {$company_email} for company ID {$company_id}");
            
            return [
                'success' => true,
                'message' => 'Message sent successfully',
                'sent_to' => $company_email,
                'sent_at' => current_time('mysql')
            ];
        } else {
            error_log("Failed to send contact message from {$sender_email} to {$company_email}");
            return new WP_Error('email_failed', 'Failed to send message', ['status' => 500]);
        }
    }
}

// Gallery upload function
function custom_upload_gallery_photo($request) {
    // Log the request for debugging
    error_log('Gallery upload started');
    error_log('Request params: ' . print_r($request->get_params(), true));
    error_log('FILES: ' . print_r($_FILES, true));
    
    // Check if user is logged in
    if (!is_user_logged_in()) {
        error_log('User not logged in');
        return new WP_Error('unauthorized', 'You must be logged in to upload photos.', array('status' => 401));
    }
    
    $current_user = wp_get_current_user();
    error_log('Current user ID: ' . $current_user->ID);
    
    $company_id = $request->get_param('company_id');
    error_log('Company ID: ' . $company_id);
    
    // Verify the company exists and user has permission
    $company = get_post($company_id);
    if (!$company) {
        error_log('Company not found: ' . $company_id);
        return new WP_Error('not_found', 'Company not found.', array('status' => 404));
    }
    
    error_log('Company post_type: ' . $company->post_type);
    error_log('Company author: ' . $company->post_author);
    
    // Check if current user is the owner of this company
    if ($company->post_author != $current_user->ID) {
        error_log('User is not owner. Company author: ' . $company->post_author . ', Current user: ' . $current_user->ID);
        return new WP_Error('forbidden', 'You can only upload photos to your own company.', array('status' => 403));
    }
    
    // Check profile type and photo limits (use post_type, not meta)
    $profile_type = $company->post_type; // 'basic_profile', 'standard_profile', or 'premium_profile'
    $current_gallery = get_post_meta($company_id, '_gallery_photos', true) ?: array();
    $current_count = is_array($current_gallery) ? count($current_gallery) : 0;
    
    error_log('Profile type: ' . $profile_type);
    error_log('Current gallery count: ' . $current_count);
    
    // Define limits based on profile type
    $limits = array(
        'basic_profile' => 0,
        'standard_profile' => 5,
        'premium_profile' => 15
    );
    
    $max_photos = isset($limits[$profile_type]) ? $limits[$profile_type] : 0;
    error_log('Max photos allowed: ' . $max_photos);
    
    if ($max_photos == 0) {
        error_log('Basic profile - no gallery allowed');
        return new WP_Error('upgrade_required', 'Basic profile does not support gallery photos. Please upgrade to Standard or Premium.', array('status' => 403));
    }
    
    if ($current_count >= $max_photos) {
        error_log('Photo limit reached');
        return new WP_Error('limit_exceeded', "You have reached the maximum number of photos ($max_photos) for your $profile_type.", array('status' => 403));
    }
    
    // Handle file upload
    if (empty($_FILES['photo'])) {
        error_log('No file in request');
        return new WP_Error('no_file', 'No photo file provided.', array('status' => 400));
    }
    
    $file = $_FILES['photo'];
    error_log('File details: ' . print_r($file, true));
    
    // Check for upload errors
    if ($file['error'] !== UPLOAD_ERR_OK) {
        error_log('File upload error code: ' . $file['error']);
        return new WP_Error('upload_error', 'File upload error: ' . $file['error'], array('status' => 400));
    }
    
    // Validate file type
    $allowed_types = array('image/jpeg', 'image/jpg', 'image/png');
    if (!in_array($file['type'], $allowed_types)) {
        error_log('Invalid file type: ' . $file['type']);
        return new WP_Error('invalid_type', 'Only PNG, JPEG, and JPG files are allowed.', array('status' => 400));
    }
    
    // Validate file size (max 5MB)
    $max_size = 5 * 1024 * 1024; // 5MB in bytes
    if ($file['size'] > $max_size) {
        error_log('File too large: ' . $file['size']);
        return new WP_Error('file_too_large', 'File size must be less than 5MB.', array('status' => 400));
    }
    
    // Upload file to WordPress media library
    require_once(ABSPATH . 'wp-admin/includes/image.php');
    require_once(ABSPATH . 'wp-admin/includes/file.php');
    require_once(ABSPATH . 'wp-admin/includes/media.php');
    
    error_log('Attempting to upload file to media library');
    $attachment_id = media_handle_upload('photo', $company_id);
    
    if (is_wp_error($attachment_id)) {
        error_log('Media upload failed: ' . $attachment_id->get_error_message());
        return new WP_Error('upload_failed', 'Failed to upload photo: ' . $attachment_id->get_error_message(), array('status' => 500));
    }
    
    error_log('File uploaded successfully. Attachment ID: ' . $attachment_id);
    
    // Add gallery meta to the attachment for easy filtering
    update_post_meta($attachment_id, '_is_gallery_photo', true);
    
    // Add to gallery photos array
    $current_gallery[] = $attachment_id;
    $update_result = update_post_meta($company_id, '_gallery_photos', $current_gallery);
    
    error_log('ACF field update result: ' . ($update_result ? 'success' : 'failed'));
    
    // Get attachment data for response
    $attachment_url = wp_get_attachment_image_url($attachment_id, 'full');
    $attachment_meta = wp_get_attachment_metadata($attachment_id);
    
    error_log('Attachment URL: ' . $attachment_url);
    
    $response_data = array(
        'message' => 'Photo uploaded successfully',
        'photo' => array(
            'id' => $attachment_id,
            'url' => $attachment_url,
            'alt' => get_post_meta($attachment_id, '_wp_attachment_image_alt', true),
            'filename' => basename(get_attached_file($attachment_id))
        ),
        'gallery_count' => count($current_gallery),
        'remaining_slots' => $max_photos - count($current_gallery)
    );
    
    error_log('Sending success response: ' . print_r($response_data, true));
    
    return rest_ensure_response(array(
        'success' => true,
        'data' => $response_data
    ));
}

// Delete gallery photo function
function custom_delete_gallery_photo($request) {
    error_log('Gallery delete started');
    
    // Check if user is logged in
    if (!is_user_logged_in()) {
        error_log('User not logged in');
        return new WP_Error('unauthorized', 'You must be logged in to delete photos.', array('status' => 401));
    }
    
    $current_user = wp_get_current_user();
    $company_id = $request->get_param('company_id');
    $photo_id = $request->get_param('photo_id');
    
    error_log('Delete - Company ID: ' . $company_id . ', Photo ID: ' . $photo_id);
    
    // Verify the company exists and user has permission
    $company = get_post($company_id);
    if (!$company) {
        error_log('Company not found: ' . $company_id);
        return new WP_Error('not_found', 'Company not found.', array('status' => 404));
    }
    
    // Check if current user is the owner of this company
    if ($company->post_author != $current_user->ID) {
        error_log('User is not owner');
        return new WP_Error('forbidden', 'You can only delete photos from your own company.', array('status' => 403));
    }
    
    // Get current gallery
    $current_gallery = get_post_meta($company_id, '_gallery_photos', true) ?: array();
    error_log('Current gallery: ' . print_r($current_gallery, true));
    
    // Find and remove the photo
    $photo_index = array_search($photo_id, $current_gallery);
    if ($photo_index === false) {
        error_log('Photo not found in gallery');
        return new WP_Error('not_found', 'Photo not found in gallery.', array('status' => 404));
    }
    
    // Remove from gallery array
    unset($current_gallery[$photo_index]);
    $current_gallery = array_values($current_gallery); // Re-index array
    
    // Update gallery
    $update_result = update_post_meta($company_id, '_gallery_photos', $current_gallery);
    error_log('Gallery update result: ' . ($update_result ? 'success' : 'failed'));
    
    // Optionally delete the attachment from media library
    // wp_delete_attachment($photo_id, true);
    
    return rest_ensure_response(array(
        'success' => true,
        'data' => array(
            'message' => 'Photo deleted successfully',
            'gallery_count' => count($current_gallery)
        )
    ));
}

// Get gallery info function
function custom_get_gallery_info($request) {
    $company_id = $request->get_param('company_id');
    error_log('Gallery info - Company ID: ' . $company_id);
    
    // Verify the company exists
    $company = get_post($company_id);
    if (!$company) {
        error_log('Company not found: ' . $company_id);
        return new WP_Error('not_found', 'Company not found.', array('status' => 404));
    }
    
    // Get profile type from post_type (not meta)
    $profile_type = $company->post_type; // This will be 'basic_profile', 'standard_profile', or 'premium_profile'
    $current_gallery = get_post_meta($company_id, '_gallery_photos', true) ?: array();
    $current_count = is_array($current_gallery) ? count($current_gallery) : 0;
    
    error_log('Profile type: ' . $profile_type);
    error_log('Current gallery count: ' . $current_count);
    
    // Define limits based on profile type
    $limits = array(
        'basic_profile' => 0,
        'standard_profile' => 5,
        'premium_profile' => 15
    );
    
    $max_photos = isset($limits[$profile_type]) ? $limits[$profile_type] : 0;
    
    $response_data = array(
        'profile_type' => $profile_type,
        'max_photos' => $max_photos,
        'current_count' => $current_count,
        'remaining_slots' => max(0, $max_photos - $current_count),
        'can_upload' => $max_photos > 0 && $current_count < $max_photos
    );
    
    error_log('Gallery info response: ' . print_r($response_data, true));
    
    return rest_ensure_response(array(
        'success' => true,
        'data' => $response_data
    ));
}

// Hook the gallery functions to REST API
add_action('rest_api_init', function () {
    // Gallery upload endpoint
    register_rest_route('custom/v1', '/gallery/upload', array(
        'methods' => 'POST',
        'callback' => 'custom_upload_gallery_photo',
        'permission_callback' => '__return_true'
    ));
    
    // Gallery delete endpoint with company_id and photo_id parameters
    register_rest_route('custom/v1', '/gallery/delete/(?P<company_id>\d+)/(?P<photo_id>\d+)', array(
        'methods' => 'DELETE',  
        'callback' => 'custom_delete_gallery_photo',
        'permission_callback' => '__return_true',
        'args' => array(
            'company_id' => array(
                'required' => true,
                'validate_callback' => function($param) {
                    return is_numeric($param);
                }
            ),
            'photo_id' => array(
                'required' => true,
                'validate_callback' => function($param) {
                    return is_numeric($param);
                }
            )
        )
    ));
    
    // Gallery info endpoint with company_id parameter
    register_rest_route('custom/v1', '/gallery/info/(?P<company_id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'custom_get_gallery_info',
        'permission_callback' => '__return_true',
        'args' => array(
            'company_id' => array(
                'required' => true,
                'validate_callback' => function($param) {
                    return is_numeric($param);
                }
            )
        )
    ));
});

// Check if PIB exists in custom posts - ACF validation
function validate_unique_pib($valid, $value, $field, $input_name) {
    // Skip validation if already invalid or empty
    if (!$valid || empty($value)) {
        return $valid;
    }
    
    // Get current post ID from various sources
    $post_id = 0;
    if (isset($_POST['post_ID'])) {
        $post_id = intval($_POST['post_ID']);
    } elseif (isset($_POST['post_id'])) {
        $post_id = intval($_POST['post_id']);
    }
    
    // Log for debugging
    error_log("ACF PIB Validation - Value: $value, Post ID: $post_id, Field Name: " . $field['name']);
    
    global $wpdb;
    
    // Direct database query to check for existing PIB
    $existing_post = $wpdb->get_var($wpdb->prepare(
        "SELECT p.ID FROM {$wpdb->posts} p
        INNER JOIN {$wpdb->postmeta} pm ON p.ID = pm.post_id
        WHERE pm.meta_key = 'company_pib'
        AND pm.meta_value = %s
        AND p.post_type IN ('basic_profile', 'standard_profile', 'premium_profile')
        AND p.post_status NOT IN ('trash', 'auto-draft')
        AND p.ID != %d
        LIMIT 1",
        $value,
        $post_id
    ));
    
    if ($existing_post) {
        error_log("PIB $value already exists in post ID: $existing_post");
        return 'Ovaj PIB je već u upotrebi. Molimo unesite jedinstven PIB.';
    }
    
    error_log("PIB $value is unique, validation passed");
    return $valid;
}

// Try multiple filter hooks to ensure PIB validation works
add_filter('acf/validate_value/name=company_pib', 'validate_unique_pib', 10, 4);
add_filter('acf/validate_value/key=field_company_pib', 'validate_unique_pib', 10, 4);
add_filter('acf/validate_value', 'validate_unique_pib_fallback', 10, 4);

// Fallback validation function that checks all fields
function validate_unique_pib_fallback($valid, $value, $field, $input_name) {
    // Only validate if field name contains 'pib' and it's for our post types
    if (!$valid || !isset($field['name']) || strpos($field['name'], 'pib') === false) {
        return $valid;
    }
    
    // Check if we're editing one of our custom post types
    $post_type = isset($_POST['post_type']) ? $_POST['post_type'] : '';
    if (!in_array($post_type, ['basic_profile', 'standard_profile', 'premium_profile'])) {
        return $valid;
    }
    
    // Use the main validation function
    return validate_unique_pib($valid, $value, $field, $input_name);
}

// Validate unique post title for company profiles (WordPress hook, not ACF)
function validate_unique_post_title($data, $postarr) {
    // Only validate our custom post types
    if (!in_array($data['post_type'], ['basic_profile', 'standard_profile', 'premium_profile'])) {
        return $data;
    }
    
    // Skip validation for auto-drafts, empty titles, trash, and deletion operations
    if (in_array($data['post_status'], ['auto-draft', 'trash', 'inherit']) || empty($data['post_title'])) {
        return $data;
    }
    
    global $wpdb;
    
    $post_id = isset($postarr['ID']) ? $postarr['ID'] : 0;
    
    // Check if title already exists (excluding trash and the current post being edited)
    $existing_post = $wpdb->get_var($wpdb->prepare(
        "SELECT ID FROM {$wpdb->posts} 
        WHERE post_title = %s 
        AND post_type IN ('basic_profile', 'standard_profile', 'premium_profile')
        AND post_status NOT IN ('trash', 'auto-draft')
        AND ID != %d
        LIMIT 1",
        $data['post_title'],
        $post_id
    ));
    
    if ($existing_post) {
        // Prevent saving and show error
        wp_die(
            '<h1>Greška</h1>' .
            '<p><strong>Ovaj naziv kompanije je već u upotrebi.</strong></p>' .
            '<p>Molimo unesite jedinstven naziv kompanije.</p>' .
            '<p>Postojeći profil sa ovim nazivom: <a href="' . get_edit_post_link($existing_post) . '">Pogledaj profil #' . $existing_post . '</a></p>',
            'Duplikat naziva',
            array(
                'back_link' => true,
                'response' => 400
            )
        );
    }
    
    return $data;
}
add_filter('wp_insert_post_data', 'validate_unique_post_title', 10, 2);

// JWT Token Refresh Endpoint
add_action('rest_api_init', function () {
    register_rest_route('jwt-auth/v1', '/token/refresh', [
        'methods' => 'POST',
        'callback' => 'custom_refresh_jwt_token',
        'permission_callback' => function () {
            return is_user_logged_in();
        },
    ]);
});

function custom_refresh_jwt_token($request) {
    $current_user = wp_get_current_user();
    
    if (!$current_user || $current_user->ID === 0) {
        return new WP_Error('not_logged_in', 'User is not logged in', ['status' => 401]);
    }
    
    // Get user data
    $user = get_userdata($current_user->ID);
    if (!$user) {
        return new WP_Error('user_not_found', 'User not found', ['status' => 404]);
    }
    
    // Generate new token (using JWT Auth plugin's method)
    $secret_key = defined('JWT_AUTH_SECRET_KEY') ? JWT_AUTH_SECRET_KEY : false;
    
    if (!$secret_key) {
        return new WP_Error('jwt_not_configured', 'JWT authentication is not properly configured', ['status' => 500]);
    }
    
    $issuedAt = time();
    $notBefore = $issuedAt;
    $expire = $issuedAt + (DAY_IN_SECONDS * 7); // 7 days expiration
    
    $token_data = [
        'iss' => get_bloginfo('url'),
        'iat' => $issuedAt,
        'nbf' => $notBefore,
        'exp' => $expire,
        'data' => [
            'user' => [
                'id' => $user->ID,
                'roles' => $user->roles
            ]
        ]
    ];
    
    // Use JWT library to encode token
    try {
        $token = \Firebase\JWT\JWT::encode($token_data, $secret_key, 'HS256');
        
        return [
            'success' => true,
            'token' => $token,
            'user_display_name' => $user->display_name,
            'user_email' => $user->user_email,
            'user_pib' => get_user_meta($user->ID, 'user_pib', true),
            'expires_in' => $expire - $issuedAt
        ];
    } catch (Exception $e) {
        return new WP_Error('token_generation_failed', 'Failed to generate new token: ' . $e->getMessage(), ['status' => 500]);
    }
}

/**
 * Display company profile information in user profile for profile creators
 */
add_action('show_user_profile', 'display_user_company_profile');
add_action('edit_user_profile', 'display_user_company_profile');

function display_user_company_profile($user) {
    // Check if user has profile_creator role
    if (!in_array('profile_creator', (array) $user->roles)) {
        return;
    }
    
    // Get user's company profile
    $user_companies = get_posts([
        'post_type' => ['basic_profile', 'standard_profile', 'premium_profile'],
        'author' => $user->ID,
        'post_status' => 'publish',
        'posts_per_page' => 1,
        'orderby' => 'date',
        'order' => 'DESC'
    ]);
    
    ?>
    <h2>Profil Kompanije</h2>
    <table class="form-table">
        <tr>
            <th><label>Vaša Kompanija</label></th>
            <td>
                <?php if (!empty($user_companies)) : 
                    $company = $user_companies[0];
                    $company_name = get_the_title($company->ID);
                    $company_url = get_permalink($company->ID);
                    $profile_type = get_post_type($company->ID);
                    $profile_type_label = '';
                    
                    switch($profile_type) {
                        case 'basic_profile':
                            $profile_type_label = 'Basic';
                            break;
                        case 'standard_profile':
                            $profile_type_label = 'Standard';
                            break;
                        case 'premium_profile':
                            $profile_type_label = 'Premium';
                            break;
                    }
                ?>
                    <p>
                        <strong><?php echo esc_html($company_name); ?></strong>
                        <span style="background: #0073aa; color: white; padding: 2px 8px; border-radius: 3px; font-size: 11px; margin-left: 10px;">
                            <?php echo esc_html($profile_type_label); ?>
                        </span>
                    </p>
                    <p>
                        <a href="<?php echo esc_url($company_url); ?>" target="_blank" class="button button-secondary">
                            <span class="dashicons dashicons-visibility" style="margin-top: 3px;"></span>
                            Pogledaj Profil
                        </a>
                        <a href="<?php echo admin_url('post.php?post=' . $company->ID . '&action=edit'); ?>" class="button button-primary" style="margin-left: 10px;">
                            <span class="dashicons dashicons-edit" style="margin-top: 3px;"></span>
                            Uredi Profil
                        </a>
                    </p>
                    <p style="color: #666; font-size: 12px;">
                        <strong>Link ka profilu:</strong><br>
                        <code style="background: #f0f0f0; padding: 5px; display: inline-block; margin-top: 5px;">
                            <?php echo esc_url($company_url); ?>
                        </code>
                    </p>
                <?php else : ?>
                    <p style="color: #d63638;">
                        <span class="dashicons dashicons-warning" style="margin-top: 3px;"></span>
                        Još uvek niste kreirali profil kompanije.
                    </p>
                    <p>
                        <a href="<?php echo home_url('/create-profile'); ?>" class="button button-primary">
                            Kreiraj Profil Kompanije
                        </a>
                    </p>
                <?php endif; ?>
            </td>
        </tr>
    </table>
    <?php
}

/**
 * Automatically populate website field with company profile URL for profile creators
 */
add_action('personal_options_update', 'auto_populate_user_website_with_company');
add_action('edit_user_profile_update', 'auto_populate_user_website_with_company');

function auto_populate_user_website_with_company($user_id) {
    // Check if user has profile_creator role
    $user = get_userdata($user_id);
    if (!in_array('profile_creator', (array) $user->roles)) {
        return;
    }
    
    // Get user's company profile
    $user_companies = get_posts([
        'post_type' => ['basic_profile', 'standard_profile', 'premium_profile'],
        'author' => $user_id,
        'post_status' => 'publish',
        'posts_per_page' => 1,
        'orderby' => 'date',
        'order' => 'DESC'
    ]);
    
    // If company exists, update website field
    if (!empty($user_companies)) {
        $company = $user_companies[0];
        $company_url = get_permalink($company->ID);
        
        // Update user website field
        wp_update_user([
            'ID' => $user_id,
            'user_url' => $company_url
        ]);
        
        error_log("Updated website URL for user {$user_id} with company profile link: {$company_url}");
    }
}

/**
 * Automatically set website URL when a profile creator creates a company profile
 */
add_action('publish_basic_profile', 'set_user_website_on_profile_publish', 10, 2);
add_action('publish_standard_profile', 'set_user_website_on_profile_publish', 10, 2);
add_action('publish_premium_profile', 'set_user_website_on_profile_publish', 10, 2);

function set_user_website_on_profile_publish($post_id, $post) {
    // Get the author
    $author_id = $post->post_author;
    $user = get_userdata($author_id);
    
    // Check if user has profile_creator role
    if (!in_array('profile_creator', (array) $user->roles)) {
        return;
    }
    
    // Get company URL
    $company_url = get_permalink($post_id);
    
    // Update user website field
    wp_update_user([
        'ID' => $author_id,
        'user_url' => $company_url
    ]);
    
    error_log("Auto-set website URL for user {$author_id} after publishing company profile {$post_id}: {$company_url}");
}