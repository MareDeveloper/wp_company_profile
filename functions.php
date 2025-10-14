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

// Adds theme support for post formats.
if ( ! function_exists( 'twentytwentyfive_post_format_setup' ) ) :
	/**
	 * Adds theme support for post formats.
	 *
	 * @since Twenty Twenty-Five 1.0
	 *
	 * @return void
	 */
	function twentytwentyfive_post_format_setup() {
		add_theme_support( 'post-formats', array( 'aside', 'audio', 'chat', 'gallery', 'image', 'link', 'quote', 'status', 'video' ) );
	}
endif;
add_action( 'after_setup_theme', 'twentytwentyfive_post_format_setup' );

// Enqueues editor-style.css in the editors.
if ( ! function_exists( 'twentytwentyfive_editor_style' ) ) :
	/**
	 * Enqueues editor-style.css in the editors.
	 *
	 * @since Twenty Twenty-Five 1.0
	 *
	 * @return void
	 */
	function twentytwentyfive_editor_style() {
		add_editor_style( get_parent_theme_file_uri( 'assets/css/editor-style.css' ) );
	}
endif;
add_action( 'after_setup_theme', 'twentytwentyfive_editor_style' );

// Enqueues style.css on the front.
if ( ! function_exists( 'twentytwentyfive_enqueue_styles' ) ) :
	/**
	 * Enqueues style.css on the front.
	 *
	 * @since Twenty Twenty-Five 1.0
	 *
	 * @return void
	 */
	function twentytwentyfive_enqueue_styles() {
		wp_enqueue_style(
			'twentytwentyfive-style',
			get_parent_theme_file_uri( 'style.css' ),
			array(),
			wp_get_theme()->get( 'Version' )
		);
	}
endif;
add_action( 'wp_enqueue_scripts', 'twentytwentyfive_enqueue_styles' );

// Registers custom block styles.
if ( ! function_exists( 'twentytwentyfive_block_styles' ) ) :
	/**
	 * Registers custom block styles.
	 *
	 * @since Twenty Twenty-Five 1.0
	 *
	 * @return void
	 */
	function twentytwentyfive_block_styles() {
		register_block_style(
			'core/list',
			array(
				'name'         => 'checkmark-list',
				'label'        => __( 'Checkmark', 'twentytwentyfive' ),
				'inline_style' => '
				ul.is-style-checkmark-list {
					list-style-type: "\2713";
				}

				ul.is-style-checkmark-list li {
					padding-inline-start: 1ch;
				}',
			)
		);
	}
endif;
add_action( 'init', 'twentytwentyfive_block_styles' );

// Registers pattern categories.
if ( ! function_exists( 'twentytwentyfive_pattern_categories' ) ) :
	/**
	 * Registers pattern categories.
	 *
	 * @since Twenty Twenty-Five 1.0
	 *
	 * @return void
	 */
	function twentytwentyfive_pattern_categories() {

		register_block_pattern_category(
			'twentytwentyfive_page',
			array(
				'label'       => __( 'Pages', 'twentytwentyfive' ),
				'description' => __( 'A collection of full page layouts.', 'twentytwentyfive' ),
			)
		);

		register_block_pattern_category(
			'twentytwentyfive_post-format',
			array(
				'label'       => __( 'Post formats', 'twentytwentyfive' ),
				'description' => __( 'A collection of post format patterns.', 'twentytwentyfive' ),
			)
		);
	}
endif;
add_action( 'init', 'twentytwentyfive_pattern_categories' );

// Registers block binding sources.
if ( ! function_exists( 'twentytwentyfive_register_block_bindings' ) ) :
	/**
	 * Registers the post format block binding source.
	 *
	 * @since Twenty Twenty-Five 1.0
	 *
	 * @return void
	 */
	function twentytwentyfive_register_block_bindings() {
		register_block_bindings_source(
			'twentytwentyfive/format',
			array(
				'label'              => _x( 'Post format name', 'Label for the block binding placeholder in the editor', 'twentytwentyfive' ),
				'get_value_callback' => 'twentytwentyfive_format_binding',
			)
		);
	}
endif;
add_action( 'init', 'twentytwentyfive_register_block_bindings' );

// Registers block binding callback function for the post format name.
if ( ! function_exists( 'twentytwentyfive_format_binding' ) ) :
	/**
	 * Callback function for the post format name block binding source.
	 *
	 * @since Twenty Twenty-Five 1.0
	 *
	 * @return string|void Post format name, or nothing if the format is 'standard'.
	 */
	function twentytwentyfive_format_binding() {
		$post_format_slug = get_post_format();

		if ( $post_format_slug && 'standard' !== $post_format_slug ) {
			return get_post_format_string( $post_format_slug );
		}
	}
endif;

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

