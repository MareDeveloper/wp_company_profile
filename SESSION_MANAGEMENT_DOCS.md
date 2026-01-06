# Session Management System - Dokumentacija

## 📋 Pregled

Kompletan sistem za upravljanje korisničkim sesijama sa automatskim timeout-om, provеrом inaktivnosti i session persistence-om.

## 🔧 Funkcionalni Zahtevi

### ✅ **Implementirano:**

1. **Session Persistence**
   - Token se čuva u `localStorage` ako je "Remember me" checked
   - Token se čuva u `sessionStorage` ako "Remember me" nije checked
   - Sesija ostaje aktivna nakon zatvaranja taba (ako je Remember me enabled)

2. **Inactivity Timeout**
   - Automatska odjava nakon 30 minuta neaktivnosti
   - Praćenje user aktivnosti (mouse, keyboard, scroll, touch, click)
   - Auto-refresh timeout timera pri aktivnosti

3. **Session Validation**
   - Provera JWT token expiration
   - Provera inactivity timeout-a
   - Provera pri app init, tab focus, visibility change
   - Periodična provera (svaki minut)

4. **Session Warning**
   - Upozorenje 5 minuta pre isteka sesije
   - Countdown timer sa minutima i sekundama
   - Opcije: "Nastavi sesiju" ili "Odjavi se"

## 🏗️ Arhitektura

### **AuthService**

#### Properties
```typescript
private readonly INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minuta
private inactivityTimer: any = null;
```

#### Metode

**Private:**
- `saveToken(token, remember)` - Čuva token i postavlja last activity
- `removeToken()` - Uklanja token i zaustavlja timere
- `getLastActivity()` - Vraća timestamp poslednje aktivnosti
- `updateLastActivity()` - Ažurira timestamp aktivnosti
- `checkSessionValidity()` - Proverava validnost sesije
- `initializeActivityTracking()` - Inicijalizuje praćenje aktivnosti
- `startInactivityTimer()` - Pokreće timer za proveru neaktivnosti
- `stopInactivityTimer()` - Zaustavlja timer
- `resetInactivityTimer()` - Resetuje timer

**Public:**
- `validateSession()` - Poziva se za validaciju sesije
- `getRemainingSessionTime()` - Vraća preostalo vreme u milliseconds
- `isNearingTimeout(percentage)` - Proverava da li je sesija blizu timeout-a

### **SessionTimeoutWarningComponent**

#### Funkcionalnost
- Prikazuje modal warning 5 minuta pre isteka
- Countdown timer
- Opcije za produženje ili odjavu
- Auto-check svakih 10 sekundi

#### UI Elements
- Warning overlay sa blur efektom
- Modal sa countdown-om
- Akcioni dugmići
- Animacije i responzivan dizajn

## 📝 Kako Radi

### 1. **Login Flow**

```typescript
// User se loguje
authService.login(username, password, rememberMe).subscribe(response => {
  // Token se čuva u localStorage ili sessionStorage
  // Last activity se postavlja
  // Inactivity timer se pokreće
});
```

### 2. **Session Tracking**

```typescript
// Pri svakoj user aktivnosti
document.addEventListener('mousedown', () => {
  // Update last activity
  storage.setItem('lastActivity', Date.now().toString());
  
  // Reset inactivity timer
  this.resetInactivityTimer();
});
```

### 3. **Session Validation**

```typescript
// Periodično (svaki minut) i pri focus/visibility events
validateSession() {
  const token = this.getToken();
  
  // Check token expiration
  if (this.isTokenExpired(token)) {
    this.logout();
    return;
  }
  
  // Check inactivity
  const lastActivity = this.getLastActivity();
  const timeSinceLastActivity = Date.now() - lastActivity;
  
  if (timeSinceLastActivity > INACTIVITY_TIMEOUT) {
    this.logout();
    return;
  }
}
```

### 4. **Warning System**

```typescript
// Check svakih 10 sekundi
checkSessionStatus() {
  const remainingTime = authService.getRemainingSessionTime();
  
  // Show warning if < 5 minutes
  if (remainingTime < 5 * 60 * 1000) {
    this.showWarning = true;
    this.updateCountdown(remainingTime);
  }
}
```

## 🔐 Security Features

1. **JWT Token Expiration**
   - Token ima built-in expiration time
   - Automatska provera validnosti

2. **Inactivity Timeout**
   - 30-minutni timeout bez aktivnosti
   - Sprečava session hijacking

3. **Storage Separation**
   - `localStorage` za persistent sessions
   - `sessionStorage` za temporary sessions

4. **Multi-tab Sync**
   - Session validation pri tab focus
   - Konzistentna odjava kroz sve tabove

## 📱 User Experience

### **Remember Me Enabled**
✅ Session ostaje aktivna nakon zatvaranja taba  
✅ Token u localStorage  
✅ 30-minutni inactivity timeout  
✅ Warning 5 minuta pre isteka  

### **Remember Me Disabled**
❌ Session se gubi pri zatvaranju taba  
✅ Token u sessionStorage  
✅ 30-minutni inactivity timeout  
✅ Warning 5 minuta pre isteka  

## 🎨 UI Components

### **Session Warning Modal**

**Izgled:**
```
┌──────────────────────────────────┐
│ ⚠️  Vaša sesija uskoro ističe    │
├──────────────────────────────────┤
│                                  │
│    Vaša sesija će isteći za:     │
│                                  │
│        4     :     32            │
│       min        sek             │
│                                  │
│  Kliknite na "Nastavi sesiju"... │
│                                  │
│  [Nastavi sesiju] [Odjavi se]   │
│                                  │
└──────────────────────────────────┘
```

**Stil:**
- Gradient header (crveni)
- Pulsing warning ikona
- Monospace countdown font
- Smooth animations
- Mobile responsive

## 🛠️ Configuration

### **Timeout Period**
```typescript
// U auth.service.ts
private readonly INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 min

// Može se promeniti u:
private readonly INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 min
```

### **Warning Threshold**
```typescript
// U session-timeout-warning.component.ts
const fiveMinutes = 5 * 60 * 1000;

// Može se promeniti u:
const tenMinutes = 10 * 60 * 1000; // 10 min warning
```

### **Check Interval**
```typescript
// App component - session check
setInterval(() => {
  this.authService.validateSession();
}, 60000); // Svaki minut

// Warning component - countdown update
this.checkInterval = setInterval(() => {
  this.checkSessionStatus();
}, 10000); // Svakih 10 sekundi
```

## 📊 Event Tracking

### **Praćene Aktivnosti**
```typescript
const events = [
  'mousedown',    // Klik mišem
  'keydown',      // Pritisak tastera
  'scroll',       // Scroll
  'touchstart',   // Touch na mobilnom
  'click'         // Click event
];
```

## 🐛 Debugging

### **Console Logs**
```typescript
// Login
console.log('Login successful, token saved:', response.token);

// Session validation
console.log('Token expired, logging out');
console.log('Session expired due to inactivity');
console.log('Logging out due to inactivity');

// Profile features
console.log('Profile Type:', this.profileType);
console.log('Profile Features:', this.profileFeatures);
```

## 📦 Dependencies

```json
{
  "jwt-decode": "^3.x.x",  // Za dekodiranje JWT tokena
  "rxjs": "^7.x.x",        // Za observables
  "@angular/common": "^15.x.x",
  "@angular/core": "^15.x.x"
}
```

## 🚀 Deployment Notes

1. **Production Build**
   - Timeout može biti drugačiji u production-u
   - Warning threshold može biti prilagođen
   
2. **Server Configuration**
   - JWT expiration na backendu mora biti > 30 minuta
   - Preporučeno: 1-2 sata

3. **Testing**
   - Testiraj sa i bez "Remember me"
   - Testiraj multi-tab behavior
   - Testiraj warning modal
   - Testiraj na mobile device-ima

## 🔄 Future Improvements

1. **Session Extension API**
   - Backend endpoint za refresh tokena
   - Automatski refresh pre expiration-a

2. **Customizable Timeout**
   - Per-user timeout settings
   - Admin kontrola timeout periode

3. **Session Activity Log**
   - Tracking user activities
   - Security audit trail

4. **Multi-device Management**
   - Session listing across devices
   - Remote logout capability

## 📚 Usage Examples

### **Check Remaining Time**
```typescript
const remaining = this.authService.getRemainingSessionTime();
console.log(`Session expires in: ${remaining / 60000} minutes`);
```

### **Force Validation**
```typescript
this.authService.validateSession();
```

### **Check if Near Timeout**
```typescript
if (this.authService.isNearingTimeout(0.9)) {
  // 90% of timeout period has passed
  console.log('Session will expire soon!');
}
```

## ✅ Testiranje

### **Manual Tests**

1. **Login with Remember Me**
   - Login sa checked "Remember me"
   - Zatvori tab
   - Otvori novi tab
   - ✅ User je i dalje ulogovan

2. **Login without Remember Me**
   - Login bez "Remember me"
   - Zatvori tab
   - Otvori novi tab
   - ✅ User je odjavljen

3. **Inactivity Timeout**
   - Login
   - Čekaj 30 minuta bez aktivnosti
   - ✅ User je automatski odjavljen

4. **Warning Modal**
   - Login
   - Čekaj 25 minuta
   - ✅ Warning modal se prikazuje
   - Klikni "Nastavi sesiju"
   - ✅ Session se produžava

5. **Multi-tab**
   - Otvori 2 taba
   - Logout u jednom tabu
   - ✅ Session validation u drugom tabu odjavlja usera

---

**Status:** ✅ Fully Implemented  
**Version:** 1.0.0  
**Last Updated:** November 2025
