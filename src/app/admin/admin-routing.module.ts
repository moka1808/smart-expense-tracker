import { Routes } from '@angular/router';
import { AdminGuard } from '../guards/admin.guard';
import { AdminComponent } from './admin.component';
import { AdminUsersComponent } from './admin-users.component';
import { AdminCategoryComponent } from '../admin-category/admin-category.component';
import { ExpenseComponent } from '../expense/expense.component';
import { AiAnalyticsComponent } from './pages/ai-analytics/ai-analytics.component';
import { AdminDashboardComponent } from './pages/dashboard/admin-dashboard.component';
import { AllExpensesComponent } from '../expense/all-expenses.component';
import { AdminProfileComponent } from './admin-profile.component'; // ✅ ADD THIS IMPORT

export const ADMIN_ROUTES: Routes = [
  {
    path: 'admin',
    component: AdminComponent,  // Parent component with sidebar
    canActivate: [AdminGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: AdminDashboardComponent },  // Dashboard content
      { path: 'users', component: AdminUsersComponent },
      { path: 'categories', component: AdminCategoryComponent },
      { path: 'expenses', component: ExpenseComponent },
      { path: 'ai-analytics', component: AiAnalyticsComponent },
      { path: 'profile', component: AdminProfileComponent },  // ✅ ADD PROFILE ROUTE
      { path: '**', redirectTo: 'dashboard' }
    ]
  }
];