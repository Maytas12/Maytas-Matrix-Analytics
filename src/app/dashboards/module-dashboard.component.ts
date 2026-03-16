import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';

@Component({
  selector: 'app-module-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './module-dashboard.component.html',
  styleUrls: ['./module-dashboard.component.scss']
})
export class ModuleDashboardComponent {
  constructor(private router: Router) {}

  // List of available dashboard modules
  modules = [
    {
      name: 'Central Command Dashboard',
      description: 'Monitor and control central operations.',
      link: '/dashboards/central-command',
      icon: 'fas fa-chart-line'
    },
    {
      name: 'Matrix Device Health Dashboard',
      description: 'Oversee the health and status of matrix devices.',
      link: '#',
      //link: '/dashboards/matrix-device-health',
      icon: 'fas fa-heartbeat'
    }
  ];

  logout() {
    this.router.navigate(['/login']);
  }
}

