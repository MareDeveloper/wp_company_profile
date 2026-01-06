import { Component, OnInit } from '@angular/core';
import { Router, NavigationStart, NavigationCancel, NavigationEnd } from '@angular/router';
import { Location, LocationStrategy, PathLocationStrategy } from '@angular/common';
import { filter } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { ContentProtectionService } from './services/content-protection.service';
declare let $: any;

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    providers: [
        Location, {
            provide: LocationStrategy,
            useClass: PathLocationStrategy
        }
    ]
})
export class AppComponent implements OnInit {
    location: any;
    routerSubscription: any;

    constructor(
        private router: Router, 
        private authService: AuthService,
        private contentProtectionService: ContentProtectionService
    ) {
        // Content protection service initializes automatically via its constructor
    }

    ngOnInit(){
        this.recallJsFuntions();
        
        // Check session validity on app initialization
        this.authService.validateSession();

        // Check token expiration periodically (every minute)
        setInterval(() => {
            this.authService.validateSession();
        }, 60000);
        
        // Check session when window gains focus (user returns to tab)
        window.addEventListener('focus', () => {
            this.authService.validateSession();
        });
        
        // Check session when page becomes visible (mobile/desktop)
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                this.authService.validateSession();
            }
        });
    }

    recallJsFuntions() {
        this.router.events
        .subscribe((event) => {
            if ( event instanceof NavigationStart ) {
                $('.preloader').fadeIn('slow');
            }
        });
        this.routerSubscription = this.router.events
        .pipe(filter(event => event instanceof NavigationEnd || event instanceof NavigationCancel))
        .subscribe(event => {
            $.getScript('../assets/js/custom.js');
            $('.preloader').fadeOut('slow');
            this.location = this.router.url;
            if (!(event instanceof NavigationEnd)) {
                return;
            }
            window.scrollTo(0, 0);
        });
    }
}