import { Component, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from 'src/app/auth.service';

@Component({
  selector: 'app-session-timeout-warning',
  templateUrl: './session-timeout-warning.component.html',
  styleUrls: ['./session-timeout-warning.component.scss']
})
export class SessionTimeoutWarningComponent implements OnInit, OnDestroy {
  showWarning = false;
  remainingMinutes = 0;
  remainingSeconds = 0;
  private checkInterval: any;

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    // Check session status every 10 seconds
    this.checkInterval = setInterval(() => {
      this.checkSessionStatus();
    }, 10000);
  }

  ngOnDestroy(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
  }

  private checkSessionStatus(): void {
    const remainingTime = this.authService.getRemainingSessionTime();
    
    if (remainingTime === null || remainingTime <= 0) {
      this.showWarning = false;
      return;
    }

    // Show warning if less than 5 minutes remaining
    const fiveMinutes = 5 * 60 * 1000;
    if (remainingTime < fiveMinutes) {
      this.showWarning = true;
      this.updateRemainingTime(remainingTime);
    } else {
      this.showWarning = false;
    }
  }

  private updateRemainingTime(milliseconds: number): void {
    const totalSeconds = Math.floor(milliseconds / 1000);
    this.remainingMinutes = Math.floor(totalSeconds / 60);
    this.remainingSeconds = totalSeconds % 60;
  }

  extendSession(): void {
    // User activity will automatically extend session
    // Just trigger an update by clicking this button
    this.authService.validateSession();
    this.showWarning = false;
  }

  logout(): void {
    this.authService.logout();
  }
}
