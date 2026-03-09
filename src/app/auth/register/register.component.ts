import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service'; // ✅ FIXED PATH

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {

  user = {
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  };

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  register() {
    console.log('✅ Register button clicked');

    // 1️⃣ Empty validation
    if (
      !this.user.name ||
      !this.user.email ||
      !this.user.phone ||
      !this.user.password ||
      !this.user.confirmPassword
    ) {
      alert('All fields are required');
      return;
    }

    // 2️⃣ Phone validation
    if (!/^[0-9]{10}$/.test(this.user.phone)) {
      alert('Phone number must be 10 digits');
      return;
    }

    // 3️⃣ Password length
    if (this.user.password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    // 4️⃣ Password match
    if (this.user.password !== this.user.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    // 5️⃣ Prepare payload
    const payload = {
      name: this.user.name,
      email: this.user.email,
      phone: this.user.phone,
      password: this.user.password,
      role: 'user'
    };

    console.log('📤 Sending payload:', payload);

    // 6️⃣ API call → MongoDB
    this.auth.register(payload).subscribe({
      next: (res) => {
        console.log('✅ Registration success:', res);
        alert('Registration successful');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        console.error('❌ Registration error:', err);
        alert(err.error?.message || 'Registration failed');
      }
    });
  }
}
