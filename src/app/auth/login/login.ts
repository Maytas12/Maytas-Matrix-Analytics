import { Component, NgZone, ChangeDetectorRef, OnInit, OnDestroy } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { ToastService } from '../../services/toast.service';
import { AuthService } from '../../services/auth.service';

type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  standalone: true,
})
export class Login implements OnInit, OnDestroy {
  loginForm: FormGroup;
  focusedFields: { [key: string]: boolean } = {
    userid: false,
    password: false
  };
  showCredentialsError = false;
  isSubmitting = false;
  
  // Forgot Password Modal
  showForgotPasswordModal = false;
  forgotPasswordForm: FormGroup;
  isVerified = false;
  isVerifying = false;
  isChangingPassword = false;
  forgotPasswordError = '';
  forgotPasswordSuccess = false;
  
  // Time-based properties
  currentTime!: Date;
  timePeriod: TimePeriod = 'morning';
  sunPosition = { top: '5%', right: '12%' };
  moonPosition = { top: '5%', right: '12%' };
  showSun = true;
  showMoon = false;
  showStars = false;
  showBirds = true;
  showPlane = true;
  
  private timeUpdateInterval: any;

  constructor(
    private fb: FormBuilder, 
    private router: Router, 
    private ngZone: NgZone, 
    private cdr: ChangeDetectorRef,
    private apiService: ApiService,
    private toastService: ToastService,
    private authService: AuthService
  ) {
    this.loginForm = this.fb.group({
      userid: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(5)]]
    });
    
    this.forgotPasswordForm = this.fb.group({
      userId: ['', Validators.required],
      mobileNumber: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(12), this.mobileValidator]],
      newPassword: ['', [Validators.required, Validators.minLength(5)]],
      confirmPassword: ['', [Validators.required, Validators.minLength(5)]]
    });


  }

  ngOnInit() {
    this.updateTimeBasedSettings();
    
    // Update time every minute
    this.timeUpdateInterval = setInterval(() => {
      this.updateTimeBasedSettings();
    }, 60000);
  }

  ngOnDestroy() {
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
    }
  }

  private updateTimeBasedSettings() {
    this.currentTime = new Date();
    const hours = this.currentTime.getHours();
    const minutes = this.currentTime.getMinutes();
    const timeInMinutes = hours * 60 + minutes;

    // Determine time period
    if (hours >= 5 && hours < 12) {
      this.timePeriod = 'morning';
      this.showSun = true;
      this.showMoon = false;
      this.showStars = false;
      this.showBirds = true;
      this.showPlane = true;
      this.sunPosition = {
        top: `${15 - (timeInMinutes - 300) * 0.02}%`,
        right: `${12 + (timeInMinutes - 300) * 0.03}%`
      };
    } else if (hours >= 12 && hours < 17) {
      this.timePeriod = 'afternoon';
      this.showSun = true;
      this.showMoon = false;
      this.showStars = false;
      this.showBirds = true;
      this.showPlane = true;
      this.sunPosition = {
        top: '5%',
        right: '12%'
      };
    } else if (hours >= 17 && hours < 20) {
      this.timePeriod = 'evening';
      this.showSun = true;
      this.showMoon = false;
      this.showStars = hours >= 19;
      this.showBirds = hours < 18;
      this.showPlane = hours < 18;
      this.sunPosition = {
        top: `${5 + (timeInMinutes - 1020) * 0.08}%`,
        right: `${12 + (timeInMinutes - 1020) * 0.05}%`
      };
    } else {
      this.timePeriod = 'night';
      this.showSun = false;
      this.showMoon = true;
      this.showStars = true;
      this.showBirds = false;
      this.showPlane = false;
      const nightMinutes = (hours < 5 ? hours + 24 : hours) * 60 + minutes;
      this.moonPosition = {
        top: `${5 + Math.abs(nightMinutes - 1320) * 0.01}%`,
        right: `${12 + Math.sin((nightMinutes - 1200) * Math.PI / 720) * 20}%`
      };
    }
    
    this.cdr.detectChanges();
  }

  getTimePeriodClass(): string {
    return this.timePeriod;
  }

  onFocus(fieldName: string) {
    this.focusedFields[fieldName] = true;
  }

  onBlur(fieldName: string) {
    this.focusedFields[fieldName] = false;
  }

  isFieldFocused(fieldName: string): boolean {
    return this.focusedFields[fieldName] || false;
  }

  hasValue(fieldName: string): boolean {
    const control = this.loginForm.get(fieldName);
    return control ? !!control.value : false;
  }

  isSubmitDisabled(): boolean {
    return this.loginForm.invalid || this.isSubmitting;
  }

  onSubmit() {
    this.loginForm.markAllAsTouched();

    if (this.loginForm.valid) {
      this.isSubmitting = true;

      const { userid, password } = this.loginForm.value;

      this.apiService.login(userid, password).subscribe({
        next: (response: any) => {
          this.isSubmitting = false;
          
         
          // Handle success
          if (response && response.status === 'Success') {
            // Store user info in localStorage
            localStorage.setItem('userId', response.userId);
            localStorage.setItem('userName', response.name);
            localStorage.setItem('userRole', response.role);
            
            this.toastService.success('Login successful! Redirecting...');
            
            // Small delay to allow toast to show before navigation
            setTimeout(() => {
              this.router.navigate(['/dashboards']);
            }, 500);
          } 
          // Handle error response - check multiple possible error message properties
          else if (response) {
            // Try to get error message from various possible properties
            const errorMessage = response.status || response.message || response.error || response.errorMessage || response.msg || 'Login failed. Please try again.';
            this.toastService.error(errorMessage);
          }
          // Fallback for unexpected response
          else {
           
            this.toastService.error('Login failed. Please try again.');
          }
        },
        error: (error: any) => {
          this.isSubmitting = false;
        
          
          // Extract error message from HTTP error response
          let errorMessage = 'Connection error. Please try again.';
          if (error && error.error) {
            // Try to get error message from error response body
            errorMessage = error.error.status || error.error.message || error.error.error || error.error.msg || errorMessage;
          } else if (error && error.message) {
            errorMessage = error.message;
          }
          
          // Show network error on toast
          this.toastService.error(errorMessage);
        }
      });
    }
  }

  // ─────────────────────────────────────────────
  // FORGOT PASSWORD METHODS
  // ─────────────────────────────────────────────
  
  openForgotPasswordModal() {
    this.showForgotPasswordModal = true;
    this.isVerified = false;
    this.isVerifying = false;
    this.isChangingPassword = false;
    this.forgotPasswordError = '';
    this.forgotPasswordSuccess = false;
    this.forgotPasswordForm.reset();
    // Force validation update
    setTimeout(() => {
      this.forgotPasswordForm.updateValueAndValidity();
    });
  }


  closeForgotPasswordModal() {
    this.showForgotPasswordModal = false;
    this.forgotPasswordForm.reset();
    this.isVerified = false;
    this.forgotPasswordError = '';
    this.forgotPasswordSuccess = false;
  }

  onVerify() {
    debugger;
    this.forgotPasswordForm.markAllAsTouched();
    
    // if (this.forgotPasswordForm.valid) {
     if (true) {
      const userId = this.forgotPasswordForm.get('userId')?.value;
      const mobileNumber = this.forgotPasswordForm.get('mobileNumber')?.value;

      this.isVerifying = true;
      this.forgotPasswordError = '';

      // TODO: Uncomment when API is ready
      this.apiService.forgotPassword(userId, mobileNumber, '', 'VERIFY').subscribe({
        next: (response: any) => {
          this.isVerifying = false;
          if (response && response.status === 'Success') {
            this.isVerified = true;
          } else {
            this.forgotPasswordError = response?.message || 'Verification failed. Please try again.';
          }
          this.cdr.detectChanges();
        },
        error: (error: any) => {
          this.isVerifying = false;
          this.forgotPasswordError = 'Connection error. Please try again.';
          this.cdr.detectChanges();
        }
      });
    }
  }


  onChangePassword() {
    this.forgotPasswordForm.markAllAsTouched();
    
    const userId = this.forgotPasswordForm.get('userId')?.value;
    const mobileNumber = this.forgotPasswordForm.get('mobileNumber')?.value;
    const newPassword = this.forgotPasswordForm.get('newPassword')?.value;
    const confirmPassword = this.forgotPasswordForm.get('confirmPassword')?.value;

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      this.forgotPasswordError = 'Passwords do not match. Please try again.';
      return;
    }

    if (userId && mobileNumber && newPassword) {
      this.isChangingPassword = true;
      this.forgotPasswordError = '';

      // Static dummy logic - replace with real API call later
      setTimeout(() => {
        this.isChangingPassword = false;
        this.forgotPasswordSuccess = true;
        this.cdr.detectChanges();
        
        // Show success message and close modal after delay
        setTimeout(() => {
          this.toastService.success('Password changed successfully! You can now login with your new password.');
          this.closeForgotPasswordModal();
        }, 2000);
      }, 1500);

      this.apiService.forgotPassword(userId, mobileNumber, newPassword, 'RESET').subscribe({
        next: (response: any) => {
          this.isChangingPassword = false;
          if (response && response.status === 'Success') {
            this.forgotPasswordSuccess = true;
            setTimeout(() => {
              this.toastService.success('Password changed successfully! You can now login with your new password.');
              this.closeForgotPasswordModal();
            }, 2000);
          } else {
            this.forgotPasswordError = response?.message || 'Failed to change password. Please try again.';
          }
          this.cdr.detectChanges();
        },
        error: (error: any) => {
          this.isChangingPassword = false;
          this.forgotPasswordError = 'Connection error. Please try again.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  isForgotPasswordFormValid(): boolean {
    if (this.isVerified) {
      const newPassword = this.forgotPasswordForm.get('newPassword')?.value;
      const confirmPassword = this.forgotPasswordForm.get('confirmPassword')?.value;
      return newPassword && confirmPassword && newPassword.length >= 5 && newPassword === confirmPassword;
    } else {
      return this.forgotPasswordForm.valid;
    }
  }

  get mobileNumberControl() {
    return this.forgotPasswordForm.get('mobileNumber');
  }

  get mobileNumberErrors() {
    const control = this.mobileNumberControl;
    if (!control) return null;
    if (control.errors) {
      if (control.errors['required']) return 'Mobile Number is required';
      if (control.errors['minlength']) return 'Mobile Number must be at least 10 digits';
      if (control.errors['maxlength']) return 'Mobile Number cannot exceed 12 digits';
      if (control.errors['mobilePattern']) return 'Only numbers allowed';
      if (control.errors['allSameDigits']) return 'Avoid repetitive digits like 000... or 111...';
    }
    return null;
  }

  private mobileValidator(control: any): { [key: string]: any } | null {
    const value = control.value;
    if (!value) return null;

    const trimmedValue = value.trim();

    // Check length first
    if (trimmedValue.length < 10 || trimmedValue.length > 12) {
      return { mobilePattern: true };
    }

    // Check if only digits
    if (!/^\d+$/.test(trimmedValue)) {
      return { mobilePattern: true };
    }

    // Check if all digits are the same
    const firstDigit = trimmedValue[0];
    if (trimmedValue.split('').every((digit: string) => digit === firstDigit)) {
      return { allSameDigits: true };
    }

    return null;
  }


}

