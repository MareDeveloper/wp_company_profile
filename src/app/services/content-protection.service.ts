import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class ContentProtectionService {
  private devToolsOpen = false;
  private threshold = 160;
  private isDevelopment = false;

  constructor(private router: Router) {
    this.checkEnvironment();
    if (!this.isDevelopment) {
      this.initializeProtection();
    }
  }

  private checkEnvironment(): void {
    const currentUrl = window.location.href;
    this.isDevelopment = currentUrl.includes('localhost:4200') || 
                        currentUrl.includes('127.0.0.1:4200') ||
                        currentUrl.includes('localhost:4201') ||
                        currentUrl.includes('127.0.0.1:4201');
    
    if (this.isDevelopment) {
      console.log('🚀 Development mode detected - Content protection disabled');
      this.addDevelopmentIndicator();
    } else {
      // Add CSS class to enable protection styles
      document.body.classList.add('content-protected');
    }
  }

  private initializeProtection(): void {
    // Disable right-click context menu
    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.showWarning('Right-click is disabled on this website.');
      return false;
    });

    // Disable text selection with mouse
    document.addEventListener('selectstart', (e) => {
      e.preventDefault();
      return false;
    });

    // Disable drag start
    document.addEventListener('dragstart', (e) => {
      e.preventDefault();
      return false;
    });

    // Disable copy, cut, paste shortcuts and dev tools
    document.addEventListener('keydown', (e) => {
      this.handleKeydown(e);
    });

    // Detect developer tools
    this.detectDevTools();

    // Disable F12 and other dev shortcuts
    this.disableDevShortcuts();

    // Detect focus change (dev tools opening)
    this.detectFocusChange();

    // Console warning message
    this.addConsoleWarning();
  }

  private handleKeydown(e: KeyboardEvent): void {
    // Disable common shortcuts
    const forbiddenKeys = [
      // Copy, Cut, Paste
      { key: 'c', ctrl: true },
      { key: 'x', ctrl: true },
      { key: 'v', ctrl: true },
      { key: 'a', ctrl: true }, // Select all
      
      // Save page
      { key: 's', ctrl: true },
      
      // View source
      { key: 'u', ctrl: true },
      
      // Developer tools
      { key: 'F12', ctrl: false },
      { key: 'i', ctrl: true, shift: true },
      { key: 'j', ctrl: true, shift: true },
      { key: 'c', ctrl: true, shift: true },
      
      // Print
      { key: 'p', ctrl: true },
      
      // Find
      { key: 'f', ctrl: true },
      { key: 'g', ctrl: true },
      { key: 'h', ctrl: true },
    ];

    const pressed = {
      key: e.key.toLowerCase(),
      ctrl: e.ctrlKey || e.metaKey,
      shift: e.shiftKey,
      alt: e.altKey
    };

    // Check if current key combination is forbidden
    const isForbidden = forbiddenKeys.some(forbidden => {
      if (forbidden.key === 'F12') {
        return e.key === 'F12';
      }
      return forbidden.key === pressed.key && 
             forbidden.ctrl === pressed.ctrl && 
             (forbidden.shift === undefined || forbidden.shift === pressed.shift);
    });

    if (isForbidden) {
      e.preventDefault();
      e.stopPropagation();
      this.showWarning('This keyboard shortcut is disabled.');
      return;
    }

    // Additional check for Escape key to prevent closing dev tools
    if (e.key === 'Escape' && this.devToolsOpen) {
      e.preventDefault();
      this.handleDevToolsDetected();
    }
  }

  private disableDevShortcuts(): void {
    // Disable F12
    document.addEventListener('keydown', (e) => {
      if (e.key === 'F12') {
        e.preventDefault();
        this.handleDevToolsDetected();
        return false;
      }
    });

    // Additional protection against common dev shortcuts
    window.addEventListener('keydown', (e) => {
      if (
        // F12
        e.keyCode === 123 ||
        // Ctrl+Shift+I
        (e.ctrlKey && e.shiftKey && e.keyCode === 73) ||
        // Ctrl+Shift+J
        (e.ctrlKey && e.shiftKey && e.keyCode === 74) ||
        // Ctrl+U
        (e.ctrlKey && e.keyCode === 85) ||
        // Ctrl+Shift+C
        (e.ctrlKey && e.shiftKey && e.keyCode === 67)
      ) {
        e.preventDefault();
        this.handleDevToolsDetected();
        return false;
      }
    });
  }

  private detectDevTools(): void {
    // Method 1: Check window size difference
    setInterval(() => {
      if (
        window.outerHeight - window.innerHeight > this.threshold ||
        window.outerWidth - window.innerWidth > this.threshold
      ) {
        if (!this.devToolsOpen) {
          this.devToolsOpen = true;
          this.handleDevToolsDetected();
        }
      } else {
        this.devToolsOpen = false;
      }
    }, 500);

    // Method 2: Console detection
    let devtools = { open: false, orientation: null };
    const threshold = 160;

    setInterval(() => {
      if (
        window.outerHeight - window.innerHeight > threshold ||
        window.outerWidth - window.innerWidth > threshold
      ) {
        if (!devtools.open) {
          devtools.open = true;
          this.handleDevToolsDetected();
        }
      } else {
        devtools.open = false;
      }
    }, 500);

    // Method 3: Debug detection using console.log
    let element = new Image();
    Object.defineProperty(element, 'id', {
      get: () => {
        this.handleDevToolsDetected();
      }
    });

    setInterval(() => {
      console.log('%c', element);
    }, 1000);
  }

  private detectFocusChange(): void {
    let hidden: string, visibilityChange: string;

    if (typeof document.hidden !== "undefined") {
      hidden = "hidden";
      visibilityChange = "visibilitychange";
    } else if (typeof (document as any).msHidden !== "undefined") {
      hidden = "msHidden";
      visibilityChange = "msvisibilitychange";
    } else if (typeof (document as any).webkitHidden !== "undefined") {
      hidden = "webkitHidden";
      visibilityChange = "webkitvisibilitychange";
    }

    if (hidden && visibilityChange) {
      document.addEventListener(visibilityChange, () => {
        if ((document as any)[hidden]) {
          // Page is hidden, might be dev tools
          setTimeout(() => {
            if ((document as any)[hidden]) {
              this.handleDevToolsDetected();
            }
          }, 1000);
        }
      });
    }
  }

  private handleDevToolsDetected(): void {
    this.showDevToolsWarning();
    
    // Optionally redirect to home page
    setTimeout(() => {
      this.router.navigate(['/']);
    }, 3000);

    // Clear the page content
    // document.body.innerHTML = '<div style="display:flex;justify-content:center;align-items:center;height:100vh;font-size:24px;color:red;">Developer tools detected! Access denied.</div>';
  }

  private showWarning(message: string): void {
    // Create temporary warning toast
    const warning = document.createElement('div');
    warning.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ff4444;
      color: white;
      padding: 15px 20px;
      border-radius: 5px;
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 14px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    `;
    warning.textContent = message;
    document.body.appendChild(warning);

    setTimeout(() => {
      if (warning.parentNode) {
        warning.parentNode.removeChild(warning);
      }
    }, 3000);
  }

  private showDevToolsWarning(): void {
    const warning = document.createElement('div');
    warning.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.9);
      color: white;
      display: flex;
      justify-content: center;
      align-items: center;
      flex-direction: column;
      z-index: 999999;
      font-family: Arial, sans-serif;
      text-align: center;
    `;
    
    warning.innerHTML = `
      <div style="max-width: 500px; padding: 40px;">
        <h2 style="color: #ff4444; margin-bottom: 20px;">⚠️ Access Restricted</h2>
        <p style="font-size: 18px; margin-bottom: 20px;">
          Developer tools have been detected. This content is protected.
        </p>
        <p style="font-size: 14px; color: #ccc;">
          You will be redirected to the homepage in 3 seconds...
        </p>
      </div>
    `;
    
    document.body.appendChild(warning);

    setTimeout(() => {
      if (warning.parentNode) {
        warning.parentNode.removeChild(warning);
      }
    }, 3000);
  }

  private addConsoleWarning(): void {
    console.log('%c🛑 STOP!', 'color: red; font-size: 50px; font-weight: bold;');
    console.log('%cThis is a browser feature intended for developers. Content on this website is protected. Unauthorized access attempts are logged.', 'color: red; font-size: 16px;');
    console.log('%cIf someone told you to copy-paste something here, it is likely a scam.', 'color: orange; font-size: 14px;');
  }

  // Method to temporarily disable protection for specific elements (like forms)
  enableTextSelection(element: HTMLElement): void {
    element.style.webkitUserSelect = 'text';
    (element.style as any).mozUserSelect = 'text';
    (element.style as any).msUserSelect = 'text';
    element.style.userSelect = 'text';
  }

  // Method to disable protection for input fields
  enableInputs(): void {
    const inputs = document.querySelectorAll('input, textarea, [contenteditable="true"]');
    inputs.forEach((input) => {
      this.enableTextSelection(input as HTMLElement);
    });
  }

  // Add visual indicator for development mode
  private addDevelopmentIndicator(): void {
    const indicator = document.createElement('div');
    indicator.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      background: #28a745;
      color: white;
      padding: 5px 10px;
      border-radius: 3px;
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 12px;
      font-weight: bold;
      opacity: 0.8;
    `;
    indicator.textContent = '🚀 DEV MODE - Protection Disabled';
    document.body.appendChild(indicator);

    // Remove indicator after 5 seconds
    setTimeout(() => {
      if (indicator.parentNode) {
        indicator.parentNode.removeChild(indicator);
      }
    }, 5000);
  }
}