import { Routes } from '@angular/router';
import { ModuleDashboardComponent } from './module-dashboard.component';
import { CentralCommandDashboardComponent } from './central-command-dashboard.component';
import { MatrixDeviceHealthDashboardComponent } from './matrix-device-health-dashboard.component';

export const DASHBOARD_ROUTES: Routes = [
  { path: '', redirectTo: 'modules', pathMatch: 'full' },
  { path: 'modules', component: ModuleDashboardComponent },
  { path: 'central-command', component: CentralCommandDashboardComponent },
  { path: 'matrix-device-health', component: MatrixDeviceHealthDashboardComponent },
];

