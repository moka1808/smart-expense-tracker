import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';
import { UserComponent } from './user/user.component';
import { ExpenseComponent } from './expense/expense.component';
import { ProfileComponent } from './profile/profile.component';
import { AdminGuard } from './guards/admin.guard';
import { AdminUsersComponent } from './admin/admin-users.component';
import { AdminCategoryComponent } from './admin-category/admin-category.component';
import { IncomeComponent } from './pages/income/income.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { BudgetComponent } from './pages/budget/budget.component';
import { ADMIN_ROUTES } from './admin/admin-routing.module';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'user', component: UserComponent },
  { path: 'expense', component: ExpenseComponent }, // This is for USER side
  { path: 'profile', component: ProfileComponent },
  
  // USER PAGES
  { path: 'income', component: IncomeComponent },
  { path: 'budget', component: BudgetComponent },
  { path: 'reports', component: ReportsComponent },
  
  // ADMIN ROUTES - These will handle /admin/*
  ...ADMIN_ROUTES,

  { path: '**', redirectTo: '' }
];