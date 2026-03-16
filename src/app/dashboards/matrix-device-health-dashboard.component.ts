import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, Renderer2, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-matrix-device-health-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './matrix-device-health-dashboard.component.html',
  styleUrls: ['./matrix-device-health-dashboard.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class MatrixDeviceHealthDashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  private timeInterval: any;
  public currentTime: string = '';
  public isDark = false;

  // Dashboard Data
  dashboardData = {
    gantries: [
      {
        id: 1,
        name: "Gantry 1",
        directions: [
          {
            direction: "Direction 1",
            resourceMonitor: {
              ram: { used: 8.4, total: 16, percent: 66 },
              cpu: { cores: 4, percent: 43 },
              storage: { used: 150, total: 500, percent: 30 },
              gpu: { used: 1.5, total: 10, percent: 16 },
              status: "healthy"
            },
            networkConnectivity: {
              latency: 45,
              uptime: 99.9,
              avgLatency: 24,
              packetsPerSec: 12,
              bandwidth: { used: 4.5, total: 10 },
              status: "connected"
            }
          },
          {
            direction: "Direction 2",
            resourceMonitor: {
              ram: { used: 10.2, total: 16, percent: 72 },
              cpu: { cores: 4, percent: 58 },
              storage: { used: 200, total: 500, percent: 40 },
              gpu: { used: 2.1, total: 10, percent: 21 },
              status: "healthy"
            },
            networkConnectivity: {
              latency: 52,
              uptime: 99.8,
              avgLatency: 28,
              packetsPerSec: 15,
              bandwidth: { used: 5.2, total: 10 },
              status: "connected"
            }
          }
        ]
      },
      {
        id: 2,
        name: "Gantry 2",
        directions: [
          {
            direction: "Direction 1",
            resourceMonitor: {
              ram: { used: 6.8, total: 16, percent: 52 },
              cpu: { cores: 4, percent: 35 },
              storage: { used: 120, total: 500, percent: 24 },
              gpu: { used: 1.2, total: 10, percent: 12 },
              status: "healthy"
            },
            networkConnectivity: {
              latency: 38,
              uptime: 99.95,
              avgLatency: 20,
              packetsPerSec: 10,
              bandwidth: { used: 3.8, total: 10 },
              status: "connected"
            }
          },
          {
            direction: "Direction 2",
            resourceMonitor: {
              ram: { used: 7.5, total: 16, percent: 60 },
              cpu: { cores: 4, percent: 42 },
              storage: { used: 135, total: 500, percent: 27 },
              gpu: { used: 1.4, total: 10, percent: 14 },
              status: "healthy"
            },
            networkConnectivity: {
              latency: 41,
              uptime: 99.9,
              avgLatency: 22,
              packetsPerSec: 11,
              bandwidth: { used: 4.1, total: 10 },
              status: "connected"
            }
          }
        ]
      }
    ],
    server: {
      resourceMonitor: {
        ram: { used: 12.5, total: 32, percent: 39 },
        cpu: { cores: 8, percent: 45 },
        storage: { used: 350, total: 1000, percent: 35 },
        gpu: { used: 4.2, total: 16, percent: 26 },
        status: "healthy"
      },
      networkConnectivity: {
        latency: 25,
        uptime: 99.99,
        avgLatency: 12,
        packetsPerSec: 150,
        bandwidth: { used: 8.5, total: 10 },
        status: "connected"
      }
    },
    gantriesDeviceHealth: [
      {
        gantryId: 1,
        gantryName: "Gantry 1",
        directions: [
          {
            direction: "Direction 1",
            devices: [
              { name: "LiDAR", status: "online", ip: "192.168.1.10" },
              { name: "Radar", status: "online", ip: "192.168.1.11" },
              { name: "Front ANPR", status: "online", ip: "192.168.1.12" },
              { name: "Rear ANPR", status: "offline", message: "Camera Not Responding" },
              { name: "RFID Reader", status: "online", ip: "192.168.1.14" },
              { name: "Audit Camera", status: "online", ip: "192.168.1.15" }
            ]
          },
          {
            direction: "Direction 2",
            devices: [
              { name: "LiDAR", status: "online", ip: "192.168.2.10" },
              { name: "Radar", status: "offline", message: "Power Failure" },
              { name: "Front ANPR", status: "online", ip: "192.168.2.12" },
              { name: "Rear ANPR", status: "online", ip: "192.168.2.13" },
              { name: "RFID Reader", status: "online", ip: "192.168.2.14" },
              { name: "Audit Camera", status: "online", ip: "192.168.2.15" }
            ]
          }
        ]
      },
      {
        gantryId: 2,
        gantryName: "Gantry 2",
        directions: [
          {
            direction: "Direction 1",
            devices: [
              { name: "LiDAR", status: "online", ip: "192.168.3.10" },
              { name: "Radar", status: "online", ip: "192.168.3.11" },
              { name: "Front ANPR", status: "offline", message: "High Latency" },
              { name: "Rear ANPR", status: "online", ip: "192.168.3.13" },
              { name: "RFID Reader", status: "online", ip: "192.168.3.14" },
              { name: "Audit Camera", status: "online", ip: "192.168.3.15" }
            ]
          },
          {
            direction: "Direction 2",
            devices: [
              { name: "LiDAR", status: "online", ip: "192.168.4.10" },
              { name: "Radar", status: "online", ip: "192.168.4.11" },
              { name: "Front ANPR", status: "online", ip: "192.168.4.12" },
              { name: "Rear ANPR", status: "online", ip: "192.168.4.13" },
              { name: "RFID Reader", status: "offline", message: "Disconnected" },
              { name: "Audit Camera", status: "online", ip: "192.168.4.15" }
            ]
          }
        ]
      }
    ]
  };

  private intervals: any[] = [];
  private timeouts: any[] = [];

  constructor(
    private renderer: Renderer2,
    private el: ElementRef,
    private router: Router,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.updateTime();
    this.timeInterval = setInterval(() => this.updateTime(), 1000);

    const savedTheme = localStorage.getItem("dashboardTheme");
    this.isDark = savedTheme === "dark";
    if (this.isDark) {
      this.renderer.addClass(document.body, "dark-theme");
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initAnimations();
      this.animateProgressBars();
    }, 100);
  }

  ngOnDestroy(): void {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
    this.renderer.removeClass(document.body, "dark-theme");
    this.timeouts.forEach(t => clearTimeout(t));
    this.intervals.forEach(i => clearInterval(i));
  }

  updateTime(): void {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    };
    this.currentTime = now.toLocaleString('en-US', options);
  }

  toggleTheme(): void {
    if (document.body.classList.contains("dark-theme")) {
      this.renderer.removeClass(document.body, "dark-theme");
      localStorage.setItem("dashboardTheme", "light");
      this.isDark = false;
    } else {
      this.renderer.addClass(document.body, "dark-theme");
      localStorage.setItem("dashboardTheme", "dark");
      this.isDark = true;
    }
  }

  refreshDashboard(): void {
    window.location.reload();
  }

  goToCentralCommand(): void {
    this.router.navigate(['/dashboards/central-command']);
  }

  // Animation functions
  animateCircle(circle: SVGElement, percentText: HTMLElement): void {
    const radius = (circle as any).r.baseVal.value;
    const circumference = 2 * Math.PI * radius;
    circle.style.strokeDasharray = `${circumference}`;
    circle.style.strokeDashoffset = `${circumference}`;
    const percent = parseInt(circle.getAttribute("data-percent") || '0', 10);
    const offset = circumference - (percent / 100) * circumference;
    let current = 0;
    const increment = Math.ceil(percent / 25);
    const interval = setInterval(() => {
      if (current >= percent) {
        clearInterval(interval);
        percentText.innerText = percent + "%";
      } else {
        current += increment;
        if (current > percent) current = percent;
        percentText.innerText = current + "%";
      }
    }, 25);
    this.intervals.push(interval);
    this.timeouts.push(setTimeout(() => { circle.style.strokeDashoffset = `${offset}`; }, 100));
  }

  animateProgressBar(bar: HTMLElement): void {
    const width = bar.getAttribute('data-width');
    this.timeouts.push(setTimeout(() => { bar.style.width = width || '0'; }, 300));
  }

  initAnimations(): void {
    // Handle new ring-progress circles
    const ringProgressCircles = this.el.nativeElement.querySelectorAll(".ring-progress");
    ringProgressCircles.forEach((circle: SVGElement) => {
      const percentText = circle.closest('.metric-ring')?.querySelector('.ring-value');
      if (percentText) {
        this.animateCircle(circle, percentText as HTMLElement);
      }
    });

    // Handle mini-ring-progress circles
    const miniRingCircles = this.el.nativeElement.querySelectorAll(".mini-ring-progress");
    miniRingCircles.forEach((circle: SVGElement) => {
      const percentText = circle.closest('.mini-ring')?.querySelector('.mini-ring-text');
      if (percentText) {
        this.animateCircle(circle, percentText as HTMLElement);
      }
    });

    // Legacy support for circle-progress
    const circles = this.el.nativeElement.querySelectorAll(".circle-progress");
    circles.forEach((circle: SVGElement) => {
      const percentText = circle.closest('.circle-wrap')?.querySelector('.percent-text');
      if (percentText) {
        this.animateCircle(circle, percentText as HTMLElement);
      }
    });
  }

  animateProgressBars(): void {
    const bars = this.el.nativeElement.querySelectorAll(".progress-bar-custom");
    bars.forEach((bar: HTMLElement) => this.animateProgressBar(bar));
  }

  logout(): void {
    this.authService.logout();
  }

  // Helper methods for template
  getServerBandwidthPercent(): number {
    const bandwidth = this.dashboardData.server.networkConnectivity.bandwidth;
    return (bandwidth.used / bandwidth.total) * 100;
  }

  getGantryBandwidthPercent(direction: any): number {
    const bandwidth = direction.networkConnectivity.bandwidth;
    return (bandwidth.used / bandwidth.total) * 100;
  }

  getDeviceStatusClass(status: string): string {
    return status === 'online' ? 'online' : 'offline';
  }

  getHealthBadgeClass(offlineCount: number): string {
    return offlineCount > 0 ? 'warning' : 'healthy';
  }

  getOnlineCount(direction: any): number {
    return direction.devices.filter((d: any) => d.status === 'online').length;
  }

  getOfflineCount(direction: any): number {
    return direction.devices.filter((d: any) => d.status === 'offline').length;
  }

  getTotalOnlineDevices(gantry: any): number {
    let count = 0;
    gantry.directions.forEach((dir: any) => {
      count += dir.devices.filter((d: any) => d.status === 'online').length;
    });
    return count;
  }

  getTotalOfflineDevices(gantry: any): number {
    let count = 0;
    gantry.directions.forEach((dir: any) => {
      count += dir.devices.filter((d: any) => d.status === 'offline').length;
    });
    return count;
  }
}

