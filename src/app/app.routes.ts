// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';
import { UserComponent } from './user/user.component';
import { ExpenseComponent } from './expense/expense.component';
import { ProfileComponent } from './profile/profile.component';
import { AdminComponent } from './admin/admin.component';
import { AdminGuard } from './guards/admin.guard';
import { AdminUsersComponent } from './admin/admin-users.component';
import { AdminCategoryComponent } from './admin-category/admin-category.component';
import { IncomeComponent } from './pages/income/income.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { BudgetComponent } from './pages/budget/budget.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },

  { path: 'user', component: UserComponent },
  { path: 'expense', component: ExpenseComponent },
  { path: 'profile', component: ProfileComponent },
  
  // ADMIN ROUTES - Protected
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'admin/users',
    component: AdminUsersComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'admin/categories',
    component: AdminCategoryComponent,
    canActivate: [AdminGuard]
  },
  
  // USER PAGES
  { path: 'income', component: IncomeComponent },
  { path: 'budget', component: BudgetComponent },
  { path: 'reports', component: ReportsComponent },

  // Redirect to home if route not found
  { path: '**', redirectTo: '' }
];