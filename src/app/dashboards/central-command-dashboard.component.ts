import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, Renderer2, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { timeout, catchError } from 'rxjs/operators';
import { EMPTY } from 'rxjs';
import ApexCharts from 'apexcharts';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';


// Declare ApexCharts globally for Angular
declare const Apex: any;

@Component({
  selector: 'app-central-command-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './central-command-dashboard.component.html',
  styleUrls: ['./central-command-dashboard.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class CentralCommandDashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  private timeInterval: any;
private charts: ApexCharts.ApexOptions[] = [];
  public chartInstances: any[] = [];
  private chartRefs = new Map<string, any>();
  private popupUnlisten: (() => void)[] = [];
  private timeouts: any[] = [];
  private intervals: any[] = [];
  public currentTime: string = '';
  public isRevenueHidden = true;

  toggleRevenueHidden() {
    this.isRevenueHidden = !this.isRevenueHidden;
    this.adjustStatsGrid();
    this.cdr.detectChanges();
  }

  // Theme colors
  public isDark = false;
  private textColor = '#64748b';
  private gridColor = '#e2e8f0';

  // Before Audit Data
  public beforeAuditData = {
    statCards: {
        totalTraffic: 42892,
        trafficGrowth: 12,
        beforeAuditTotalTransactions: 10,
        revenue: 18.5,
        revenueTarget: 17.6,
        cleanTransactions: 94.3,
        activeAlerts: 5
    },
    gantryDevices: [
        { name: "ANPR Cameras", icon: "fa-solid fa-camera", online: 38, offline: 2, total: 40, color: "success" },
        { name: "LiDAR Profilers", icon: "fa-solid fa-tower-cell", online: 5, offline: 4, total: 9, color: "success" },
        { name: "Radar Units", icon: "fa-solid fa-satellite", online: 16, offline: 1, total: 17, color: "success" },
        { name: "RFID Readers", icon: "fa-solid fa-signal", online: 2, offline: 8, total: 10, color: "danger" }
    ],
    criticalAlerts: [
        { id: "#101", issue: "CPU Usage Critical", status: "Open", priority: "High" },
        { id: "#102", issue: "Database Down", status: "Open", priority: "Critical" },
        { id: "#103", issue: "Firewall Warning", status: "Investigating", priority: "Medium" },
        { id: "#104", issue: "Memory Leak Detected", status: "Open", priority: "High" },
        { id: "#105", issue: "Network Latency High", status: "Resolved", priority: "Low" }
    ],
    lpuLatency: {
        labels: ['10:00','10:10','10:20','10:30','10:40','10:50'],
        datasets: [
            { label: 'LPU-01 (Main)', data: [120,110,150,45,50,48], borderColor: '#2563eb', backgroundColor: 'rgba(37, 99, 235, 0.1)', tension: 0.4, fill: true, pointRadius: 4, pointBackgroundColor: '#2563eb' },
            { label: 'LPU-02 (Backup)', data: [50,55,60,58,52,54], borderColor: '#06b6d4', backgroundColor: 'rgba(6, 182, 212, 0.05)', tension: 0.4, borderDash: [5,5], fill: false, pointRadius: 3, pointBackgroundColor: '#06b6d4' }
        ]
    },
    trafficCountByDevice: {
        labels: ['LiDAR (Trigger)','Radar (Track)','F ANPR (Ident)','R ANPR (Ident)','RFID (pay)'],
        data: [12450, 11821,2435, 11200, 7890],
        colors: ['#3b82f6', '#14b8a6', '#f97316', '#5D3FD3', '#f59e0b']
    },
    plateMatchEfficiency: {
        labels: ['Matched (Success)', 'Mismatch (Warning)', 'Single Read (Error)'],
        data: [85, 10, 5],
        colors: ['#22c55e', '#f97316', '#ef4444']
    },
    transactionStatus: {
        labels: ['Clean FASTag', 'Violation (No Tag)','Low Balance', 'Exempt'],
        data: [78, 15, 25, 7],
        colors: ['#11FA25','#8A8AFF', '#FFDD1C', '#1CA4FF']
    },
    revenueByClass: {
        labels: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
        data: [125, 89, 67, 45, 23],
        colors: ['#3b82f6', '#14b8a6', '#f97316', '#22c55e', '#8b5cf6']
    },
    volumeByClass: {
        labels: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
        data: [4500, 3200, 2100, 1200, 800],
        colors: ['#3b82f6', '#14b8a6', '#f97316', '#22c55e', '#8b5cf6']
    },
    hourlyTrafficTrend: {
        labels: ['6AM', '7AM', '8AM', '9AM', '10AM', '11AM', '12PM', '1PM', '2PM', '3PM', '4PM', '5PM'],
        datasets: [{
          data: [1200, 2500, 4200, 3800, 3200, 2900, 3100, 2800, 2600, 2400, 2200, 1800]
        }]
    },
  peakHours: {
  hours: ['0','2','4','6','8','10','12','14','16','18','20','22'],
  lanes: [
    { name: 'Lane 1', data: [60,55,50,45,40,70,80,85,80,70,60,50] },
    { name: 'Lane 2', data: [65,60,55,50,45,75,85,90,85,75,65,55] },
    { name: 'Lane 3', data: [50,45,40,40,35,55,65,70,65,60,50,45] },
    { name: 'Lane 4', data: [40,35,30,30,30,40,50,55,50,45,40,35] }
  ]
},
    bankUpload: {
        labels: ['Total Transaction', 'Total Uploaded', 'Pending'],
        data: {
            totalTransaction: 15000,
            totalUploaded: 12500,
            pending: 2500
        },
        colors: ['#6366f1', '#22c55e', '#f59e0b']
    }
  };

  // After Audit Data
  public afterAuditData = {
    statCards: {
        totalTraffic: 51234,
        trafficGrowth: 18,
        afterAuditTotalTransactions:12,
        revenue: 22.8,
        revenueTarget: 20.0,
        cleanTransactions: 98.5,
        activeAlerts: 2
    },
    gantryDevices: [
        { name: "ANPR Cameras", icon: "fa-solid fa-camera", online: 40, offline: 0, total: 40, color: "success" },
        { name: "LiDAR Profilers", icon: "fa-solid fa-tower-cell", online: 9, offline: 0, total: 9, color: "success" },
        { name: "Radar Units", icon: "fa-solid fa-satellite", online: 17, offline: 0, total: 17, color: "success" },
        { name: "RFID Readers", icon: "fa-solid fa-signal", online: 10, offline: 0, total: 10, color: "success" }
    ],
    criticalAlerts: [
        { id: "#201", issue: "Minor CPU Spike", status: "Resolved", priority: "Low" },
        { id: "#202", issue: "Backup Restored", status: "Resolved", priority: "Medium" }
    ],
    lpuLatency: {
        labels: ['10:00','10:10','10:20','10:30','10:40','10:50'],
        datasets: [
            { label: 'LPU-01 (Main)', data: [45,42,48,38,40,35], borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', tension: 0.4, fill: true, pointRadius: 4, pointBackgroundColor: '#10b981' },
            { label: 'LPU-02 (Backup)', data: [30,32,28,35,33,31], borderColor: '#06b6d4', backgroundColor: 'rgba(6, 182, 212, 0.05)', tension: 0.4, borderDash: [5,5], fill: false, pointRadius: 3, pointBackgroundColor: '#06b6d4' }
        ]
    },
    trafficCountByDevice: {
        labels: ['LiDAR (Trigger)','Radar (Track)','F ANPR (Ident)','R ANPR (Ident)','RFID (pay)'],
        data: [12450, 11821,2435, 11200, 7890],
        colors: ['#3b82f6', '#14b8a6', '#f97316', '#5D3FD3', '#f59e0b']
    },
    plateMatchEfficiency: {
        labels: ['Matched (Success)', 'Mismatch (Warning)', 'Single Read (Error)'],
        data: [95, 3, 2],
        colors: ['#22c55e', '#f97316', '#ef4444']
    },
    transactionStatus: {
        labels: ['Clean FASTag', 'Violation (No Tag)','Low Balance', 'Exempt'],
        data: [92, 8, 12, 3],
        colors: ['#11FA25','#8A8AFF', '#FFDD1C', '#1CA4FF']
    },
    revenueByClass: {
        labels: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
        data: [155, 105, 78, 55, 32],
        colors: ['#10b981', '#14b8a6', '#f97316', '#22c55e', '#8b5cf6']
    },
    volumeByClass: {
        labels: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
        data: [5200, 3800, 2500, 1500, 1000],
        colors: ['#10b981', '#14b8a6', '#f97316', '#22c55e', '#8b5cf6']
    },
    hourlyTrafficTrend: {
        labels: ['6AM', '7AM', '8AM', '9AM', '10AM', '11AM', '12PM', '1PM', '2PM', '3PM', '4PM', '5PM'],
        datasets: [{
          data: [1500, 2900, 4800, 4400, 3800, 3400, 3600, 3300, 3000, 2800, 2500, 2100]
        }]
    },
    peakHours: {
  hours: ['0','2','4','6','8','10','12','14','16','18','20','22'],
  lanes: [
    { name: 'Lane 1', data: [70,65,60,55,50,80,90,95,90,80,70,60] },
    { name: 'Lane 2', data: [75,70,65,60,55,85,95,98,95,85,75,65] },
    { name: 'Lane 3', data: [60,55,50,50,45,65,75,80,75,70,60,55] },
    { name: 'Lane 4', data: [50,45,40,40,40,50,60,65,60,55,50,45] }
  ]
},
    bankUpload: {
        labels: ['Total Transaction', 'Total Uploaded', 'Pending'],
        data: {
            totalTransaction: 18500,
            totalUploaded: 17200,
            pending: 1300
        },
        colors: ['#6366f1', '#22c55e', '#f59e0b']
    }
  };

  // Keep backward compatibility
  public dashboardData = this.beforeAuditData;

  // Start Card Data from API
  public startCardData = {
    totalTraffic: 0,
    beforeTraffic: 0,
    afterAuditTraffic: 0,
    revenue: 0,
    cleanTransactions: 0,
    activeAlerts: 0
  };

  // Active Alerts Data from API
  public activeAlertsData: any[] = [];

  // ================= LOADING STATES FOR SKELETON LOADERS =================
  
// Summary Card Loading States
  public isSummaryCardsLoading = true;
  public isTotalTrafficLoading = true;
  public isBeforeTrafficLoading = true;
  public isAfterTrafficLoading = true;
  public isRevenueLoading = true;
  public isCleanTransactionsLoading = true;
  public isActiveAlertsLoading = true;
  
  // Critical Issues Popup Loading State
  public isCriticalAlertsLoading = true;

  // Before Audit Section Loading States
  public isBeforeAuditSystemHealthLoading = true;
  public isBeforeAuditSensorFusionLoading = true;
  public isBeforeAuditRevenueLoading = true;
  public isBeforeAuditTemporalLoading = true;
  
  // Before Audit Individual Card Loading States
  public isBeforeAuditGantryDeviceLoading = true;
  public isBeforeAuditLpuLatencyLoading = true;
  public isBeforeAuditTrafficCountLoading = true;
  public isBeforeAuditPlateMatchLoading = true;
  public isBeforeAuditTransactionLoading = true;
  public isBeforeAuditBankUploadLoading = true;
  public isBeforeAuditRevenueChartLoading = true;
  public isBeforeAuditVolumeChartLoading = true;
  public isBeforeAuditHourlyTrendLoading = true;
  public isBeforeAuditPeakHoursLoading = true;

  // After Audit Section Loading States
  public isAfterAuditSystemHealthLoading = true;
  public isAfterAuditSensorFusionLoading = true;
  public isAfterAuditRevenueLoading = true;
  public isAfterAuditTemporalLoading = true;
  
  // After Audit Individual Card Loading States
  public isAfterAuditGantryDeviceLoading = true;
  public isAfterAuditLpuLatencyLoading = true;
  public isAfterAuditTrafficCountLoading = true;
  public isAfterAuditPlateMatchLoading = true;
  public isAfterAuditTransactionLoading = true;
  public isAfterAuditBankUploadLoading = true;
  public isAfterAuditRevenueChartLoading = true;
  public isAfterAuditVolumeChartLoading = true;
  public isAfterAuditHourlyTrendLoading = true;
  public isAfterAuditPeakHoursLoading = true;

  // Pagination properties
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalPages: number = 1;

  // Get paginated alerts data
  get paginatedAlertsData(): any[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.activeAlertsData.slice(startIndex, endIndex);
  }

  // Get total number of pages
  getTotalPages(): number {
    return Math.ceil(this.activeAlertsData.length / this.itemsPerPage);
  }

  // Go to specific page
  goToPage(page: number): void {
    const totalPages = this.getTotalPages();
    if (page >= 1 && page <= totalPages) {
      this.currentPage = page;
    }
  }

  // Next page
  nextPage(): void {
    if (this.currentPage < this.getTotalPages()) {
      this.currentPage++;
    }
  }

  // Previous page
  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  // Get showing range text (e.g., "Showing 1-10 of 25")
  getShowingRange(): string {
    if (this.activeAlertsData.length === 0) {
      return 'Showing 0 of 0';
    }
    const start = (this.currentPage - 1) * this.itemsPerPage + 1;
    const end = Math.min(this.currentPage * this.itemsPerPage, this.activeAlertsData.length);
    return `Showing ${start}-${end} of ${this.activeAlertsData.length}`;
  }

  // Get visible page numbers for display
  getVisiblePages(): number[] {
    const totalPages = this.getTotalPages();
    const pages: number[] = [];
    let start = Math.max(1, this.currentPage - 2);
    let end = Math.min(totalPages, this.currentPage + 2);

    if (end - start < 4) {
      if (start === 1) {
        end = Math.min(totalPages, 5);
      } else {
        start = Math.max(1, totalPages - 4);
      }
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

constructor(
    private renderer: Renderer2, 
    private el: ElementRef, 
    private router: Router, 
    private apiService: ApiService, 
    private cdr: ChangeDetectorRef, 
    private authService: AuthService,
    private toastService: ToastService
  ) {}

  logout() {
    this.authService.logout();
  }

  goToMatrixDeviceHealth(): void {
   // this.router.navigate(['/dashboards/matrix-device-health']);
  }

  // Fetch card details from API
  fetchCardDetails() {
    // Set all summary card loading states to true
    this.isSummaryCardsLoading = true;
    this.isTotalTrafficLoading = true;
    this.isBeforeTrafficLoading = true;
    this.isAfterTrafficLoading = true;
    this.isRevenueLoading = true;
    this.isCleanTransactionsLoading = true;
    this.isActiveAlertsLoading = true;

    this.apiService.getAllCardDetails().pipe(
      timeout(10000),
      catchError(this.handleApiError.bind(this))
    ).subscribe({
      next: (response: any) => {
        // Set all summary card loading states to false when data arrives
        this.isSummaryCardsLoading = false;
        this.isTotalTrafficLoading = false;
        this.isBeforeTrafficLoading = false;
        this.isAfterTrafficLoading = false;
        this.isRevenueLoading = false;
        this.isCleanTransactionsLoading = false;
        this.isActiveAlertsLoading = false;
        
        if (response && response.status === 'Success' && response.data) {
          const data = response.data;
          
          // Store active alerts data from API
          if (response.activeAlertData) {
            this.activeAlertsData = response.activeAlertData.map((alert: any, index: number) => ({
              srNo: index + 1,
              laneHDwnID: alert.LaneHDwnID || alert.laneHDwnID || '-',
              description: alert.Description || alert.description || '-',
              downTime: alert.DownTime || alert.downTime || '-'
            }));
          }
          
          // Update beforeAuditData.statCards with API response
          // Check for multiple possible property name formats from JBKI API
          const beforeAuditTotalTransactions = data.beforeaudittotaltransactions || data.beforeAuditTotalTransactions || data.before_audit_total_transactions ||data.BeforeAuditTotalTransactions ||0;
          const afterAuditTotalTransactions = data.afterAuditTotalTransactions || data.afterAuditTotalTransactions || data.after_audit_total_transactions || data.AfterAuditTotalTransactions || 190;
          
          this.beforeAuditData.statCards = {
            totalTraffic: data.totalTraffic || data.TotalTraffic || data.total_traffic || 0,
            trafficGrowth: data.trafficGrowth || data.TrafficGrowth || data.traffic_growth || 0,
            beforeAuditTotalTransactions: beforeAuditTotalTransactions,
            revenue: data.revenue || data.Revenue || data.revenue_collection || 0,
            revenueTarget: data.revenueTarget || data.RevenueTarget || data.revenue_target || 0,
            cleanTransactions: data.cleanPercentage || data.cleanPercentage || data.clean_transactions || data.CleanTransactions || 0,
            activeAlerts: data.activeAlerts || data.ActiveAlerts || data.active_alerts || 0
          };
          
          // Update startCardData with API response
          this.startCardData = {
            totalTraffic: data.totalTraffic || data.TotalTraffic || data.total_traffic || 0,
            beforeTraffic: beforeAuditTotalTransactions,
            afterAuditTraffic: afterAuditTotalTransactions,
            revenue: data.revenue || data.Revenue || data.revenue_collection || 0,
            cleanTransactions: data.cleanPercentage || data.cleanPercentage || data.clean_transactions || data.CleanTransactions || 0,
            activeAlerts: data.activeAlerts || data.ActiveAlerts || data.active_alerts || 0
          };
          
          // Also update dashboardData for backward compatibility
          this.dashboardData.statCards = this.beforeAuditData.statCards;
          
          // Trigger change detection to update UI
          this.cdr.detectChanges();
        }
      }
    });
  }

  // Fetch Traffic Match Metrics from API (Traffic Count by Device & Plate Matching Efficiency)
  fetchTrafficMatchMetrics() {
    // Set sensor fusion loading states
    this.isBeforeAuditSensorFusionLoading = true;
    this.isAfterAuditSensorFusionLoading = true;
    this.isBeforeAuditTrafficCountLoading = true;
    this.isBeforeAuditPlateMatchLoading = true;
    this.isAfterAuditTrafficCountLoading = true;
    this.isAfterAuditPlateMatchLoading = true;

    this.apiService.getTrafficMatchMetrics().pipe(
      timeout(10000),
      catchError(this.handleApiError.bind(this))
    ).subscribe({
      next: (response: any) => {
        // Set loading states to false when data arrives
        this.isBeforeAuditSensorFusionLoading = false;
        this.isAfterAuditSensorFusionLoading = false;
        this.isBeforeAuditTrafficCountLoading = false;
        this.isBeforeAuditPlateMatchLoading = false;
        this.isAfterAuditTrafficCountLoading = false;
        this.isAfterAuditPlateMatchLoading = false;
        
        if (response && response.status === 'Success') {
          // Update Before Audit Traffic Count by Device
          if (response.beforeAudittrafficCountByDevice) {
            const beforeDevice = response.beforeAudittrafficCountByDevice;
            this.beforeAuditData.trafficCountByDevice.data = [
              beforeDevice.lidar || 0,
              beforeDevice.radar || 0,
              beforeDevice.frontAnpr || 0,
              beforeDevice.rearAnpr || 0,
              beforeDevice.rfid || 0
            ];
          }
          
          // Update After Audit Traffic Count by Device
          if (response.afterAudittrafficCountByDevice) {
            const afterDevice = response.afterAudittrafficCountByDevice;
            this.afterAuditData.trafficCountByDevice.data = [
              afterDevice.lidar || 0,
              afterDevice.radar || 0,
              afterDevice.frontAnpr || 0,
              afterDevice.rearAnpr || 0,
              afterDevice.rfid || 0
            ];
          }
          
          // Update Before Audit Plate Matching Efficiency
          if (response.beforeAuditplateMatchingEfficiency) {
            const beforePlate = response.beforeAuditplateMatchingEfficiency;
            // Handle different property name formats from API
            this.beforeAuditData.plateMatchEfficiency.data = [
              beforePlate.Matched || beforePlate.matched || beforePlate.MatchedVRN || 0,
              beforePlate.Mismatch || beforePlate.mismatch || beforePlate.MismatchVRN || 0,
              beforePlate.SingleRead || beforePlate.singleRead || 0
            ];
           
          }
          
          // Update After Audit Plate Matching Efficiency
          if (response.afterAuditplateMatchingEfficiency) {
            const afterPlate = response.afterAuditplateMatchingEfficiency;
            // Handle different property name formats from API
            this.afterAuditData.plateMatchEfficiency.data = [
              afterPlate.Matched || afterPlate.matched || afterPlate.MatchedVRN || 0,
              afterPlate.Mismatch || afterPlate.mismatch || afterPlate.MismatchVRN || 0,
              afterPlate.SingleRead || afterPlate.singleRead || 0
            ];
          
          }
          
          // Trigger change detection to update UI
          this.cdr.detectChanges();
        }
      }
    });
  }

  // Fetch Clean Transaction Status and Bank Upload Transaction Status from API
  fetchCleanAndBankUploadDetails() {
    // Set all relevant loading states
    this.isBeforeAuditSensorFusionLoading = true;
    this.isAfterAuditSensorFusionLoading = true;
    this.isBeforeAuditRevenueLoading = true;
    this.isAfterAuditRevenueLoading = true;
    this.isBeforeAuditTemporalLoading = true;
    this.isAfterAuditTemporalLoading = true;
    this.isBeforeAuditTransactionLoading = true;
    this.isAfterAuditTransactionLoading = true;
    this.isBeforeAuditBankUploadLoading = true;
    this.isAfterAuditBankUploadLoading = true;
    this.isBeforeAuditRevenueChartLoading = true;
    this.isAfterAuditRevenueChartLoading = true;
    this.isBeforeAuditVolumeChartLoading = true;
    this.isAfterAuditVolumeChartLoading = true;
    this.isBeforeAuditHourlyTrendLoading = true;
    this.isAfterAuditHourlyTrendLoading = true;
    this.isBeforeAuditPeakHoursLoading = true;
    this.isAfterAuditPeakHoursLoading = true;

    this.apiService.getCleanAndBankUploadDetails().pipe(
      timeout(10000),
      catchError(this.handleApiError.bind(this))
    ).subscribe({
      next: (response: any) => {
        // Set all loading states to false when data arrives
        this.isBeforeAuditSensorFusionLoading = false;
        this.isAfterAuditSensorFusionLoading = false;
        this.isBeforeAuditRevenueLoading = false;
        this.isAfterAuditRevenueLoading = false;
        this.isBeforeAuditTemporalLoading = false;
        this.isAfterAuditTemporalLoading = false;
        this.isBeforeAuditTransactionLoading = false;
        this.isAfterAuditTransactionLoading = false;
        this.isBeforeAuditBankUploadLoading = false;
        this.isAfterAuditBankUploadLoading = false;
        this.isBeforeAuditRevenueChartLoading = false;
        this.isAfterAuditRevenueChartLoading = false;
        this.isBeforeAuditVolumeChartLoading = false;
        this.isAfterAuditVolumeChartLoading = false;
        this.isBeforeAuditHourlyTrendLoading = false;
        this.isAfterAuditHourlyTrendLoading = false;
        this.isBeforeAuditPeakHoursLoading = false;
        this.isAfterAuditPeakHoursLoading = false;
        
   
        
        if (response && (response.Status === 'Success' || response.status === 'Success')) {
          // Update Before Audit Clean Transaction Status
          if (response.beforecleanTransaction) {
            const beforeCleanTx = response.beforecleanTransaction;
            this.beforeAuditData.transactionStatus.data = [
              beforeCleanTx.beforeClean || 0,
              beforeCleanTx.beforeViolation || 0,
              beforeCleanTx.beforeLowbalance || 0,
              beforeCleanTx.beforeExempt || 0
            ];
         
          }
          
          // Update After Audit Clean Transaction Status
          if (response.aftercleanTransaction) {
            const afterCleanTx = response.aftercleanTransaction;
            this.afterAuditData.transactionStatus.data = [
              afterCleanTx.afterClean || 0,
              afterCleanTx.afterViolation || 0,
              afterCleanTx.afterLowbalance || 0,
              afterCleanTx.afterExempt || 0
            ];
           
          }
          
          // Update Before Audit Bank Upload Transaction Status
          if (response.beforebankUploadTransaction) {
            const beforeBank = response.beforebankUploadTransaction;
            this.beforeAuditData.bankUpload.data = {
              totalTransaction: beforeBank.Total || 0,
              totalUploaded: beforeBank.uploaded || 0,
              pending: beforeBank.notUploaded || 0
            };
          
          }
          
          // Update After Audit Bank Upload Transaction Status
          if (response.afterbankUploadTransaction) {
            const afterBank = response.afterbankUploadTransaction;
            this.afterAuditData.bankUpload.data = {
              totalTransaction: afterBank.Total || 0,
              totalUploaded: afterBank.uploaded || 0,
              pending: afterBank.notUploaded || 0
            };
           
          }
          
          // Refresh dashboard to update all charts with API data
          this.refreshDashboard();
        } else {
         
        }
      }
    });
  }

  // Fetch Traffic Volume Distribution from API (Volume by Class - Before & After Audit)
  fetchHourlyTrafficTrends() {

  this.apiService.getAllHourlyTrafficTrends().pipe(

      timeout(10000),

      catchError(this.handleApiError.bind(this))

    ).subscribe({

    next: (response: any) => {

     // console.log("Hourly API:", response);

      if (response?.status === "Success") {

        

        const afterData =

          response.AfterAuditGrid ||

          response.afterAuditGrid ||

          [];

      const beforeData =

  response.BeforeAuditdata ||

  response.BeforeAuditGrid ||

  response.beforeAuditdata ||

  response.beforeAuditGrid ||

  [];

if (beforeData.length > 0) {

  this.beforeAuditData.hourlyTrafficTrend =

    this.transformHourlyData(beforeData);

}

        if (afterData.length) {

          this.afterAuditData.hourlyTrafficTrend =

            this.transformHourlyData(afterData);

        }

        setTimeout(() => {

          this.refreshHourlyTrendCharts();

        }, 300);

      }

    }

  });

}

  private transformHourlyData(rawData: any[]): any {

  const labels: string[] = [];
  const dataArr: number[] = new Array(24).fill(0);

  for (let i = 0; i < 24; i++) {

    const label =
      (i === 0 ? 12 : i > 12 ? i - 12 : i) +
      (i < 12 ? "AM" : "PM");

    labels.push(label);
  }

  rawData?.forEach((item: any) => {

    const hour = Number(item.hour ?? item.hours ?? item.Hour ?? 0);
    const traffic = Number(item.Traffic ?? item.traffic ?? 0);

    if (hour >= 0 && hour < 24) {
      dataArr[hour] = traffic;
    }

  });

  return {
    labels: labels,
    datasets: [
      {
        data: dataArr
      }
    ]
  };
}
// private transformHourlyData(rawData: any[]): any {

//   if (!Array.isArray(rawData) || rawData.length === 0) {
//     return { labels: [], datasets: [{ data: [] }] };
//   }

//   const labels: string[] = [];
//   const dataArr: number[] = [];

//   rawData.forEach((item: any) => {

//     const hour = Number(item.hour ?? item.hours ?? item.Hour ?? 0);
//     const traffic = Number(item.Traffic ?? item.traffic ?? 0);

//     // Convert hour to AM/PM format
//     const label =
//       (hour === 0 ? 12 : hour > 12 ? hour - 12 : hour) +
//       (hour < 12 ? "AM" : "PM");

//     labels.push(label);
//     dataArr.push(traffic);

//   });

//   return {
//     labels: labels,
//     datasets: [
//       {
//         data: dataArr
//       }
//     ]
//   };
// }
  private refreshHourlyTrendCharts() {
   // console.log('🔄 Refreshing hourly trend charts...');
    
    // Update Before Audit chart using reliable Map lookup
    const beforeChart = this.chartRefs.get('hourlyTrendChart-before');
    if (beforeChart) {
   //   console.log('📈 Updating before hourly chart');
      const data = this.beforeAuditData.hourlyTrafficTrend;
      beforeChart.updateOptions({ xaxis: { categories: data.labels } }, false, true);
      beforeChart.updateSeries([{ data: data.datasets[0].data }], true);
    //  console.log('✅ Updated before hourly chart:', data.datasets[0].data);
    } else {
   //   console.warn('❌ Before hourly chart instance not found');
    }

    // Update After Audit chart using reliable Map lookup
    const afterChart = this.chartRefs.get('hourlyTrendChartAfter-after');
    if (afterChart) {
  //    console.log('📈 Updating after hourly chart');
      const data = this.afterAuditData.hourlyTrafficTrend;
      afterChart.updateOptions({ xaxis: { categories: data.labels } }, false, true);
      afterChart.updateSeries([{ data: data.datasets[0].data }], true);
   //   console.log('✅ Updated after hourly chart:', data.datasets[0].data);
    } else {
   //   console.warn('❌ After hourly chart instance not found');
    }
  }

  fetchTrafficVolumeDistribution() {
    // Set volume chart loading states
    this.isBeforeAuditVolumeChartLoading = true;
    this.isAfterAuditVolumeChartLoading = true;

 //   console.log('Fetching Traffic Volume Distribution API...');
    
    this.apiService.getTrafficVolumeDistribution().pipe(
      timeout(10000),
      catchError(this.handleApiError.bind(this))
    ).subscribe({
      next: (response: any) => {
    //    console.log('Traffic Volume Distribution API Response:', response);
        
        // Set loading states to false when data arrives
        this.isBeforeAuditVolumeChartLoading = false;
        this.isAfterAuditVolumeChartLoading = false;
        
        if (response && (response.status === 'Success' || response.Status === 'Success')) {
   //       console.log('Processing Volume Data - Before:', response.beforeAuditdata);
   //       console.log('Processing Volume Data - After:', response.afterAuditGrid);
          
          // Process Before Audit Volume by Class data
          // Check for both camelCase and PascalCase from API
          const beforeData = response.beforeAuditdata || response.BeforeAuditdata || response.Beforeauditdata || response.beforeauditdata;
          const afterData = response.afterAuditGrid || response.AfterAuditGrid || response.Afterauditgrid || response.afterauditgrid;
          
          if (beforeData && beforeData.length > 0) {
            const beforeLabels: string[] = [];
            const beforeDataArr: number[] = [];
            
            beforeData.forEach((item: any) => {
              beforeLabels.push(item.ClassName || item.className || item.classname || '-');
              beforeDataArr.push(item.TotalCount || item.totalCount || item.totalcount || 0);
            });
            
            this.beforeAuditData.volumeByClass.labels = beforeLabels;
            this.beforeAuditData.volumeByClass.data = beforeDataArr;
            
      //      console.log('Before Audit Volume Updated:', this.beforeAuditData.volumeByClass);
            
            // Update Volume chart for Before Audit
            this.updateVolumeChart('before');
          }
          
          // Process After Audit Volume by Class data
          if (afterData && afterData.length > 0) {
            const afterLabels: string[] = [];
            const afterDataArr: number[] = [];
            
            afterData.forEach((item: any) => {
              afterLabels.push(item.ClassName || item.className || item.classname || '-');
              afterDataArr.push(item.TotalCount || item.totalCount || item.totalcount || 0);
            });
            
            this.afterAuditData.volumeByClass.labels = afterLabels;
            this.afterAuditData.volumeByClass.data = afterDataArr;
            
      //      console.log('After Audit Volume Updated:', this.afterAuditData.volumeByClass);
            
            // Update Volume chart for After Audit
            this.updateVolumeChart('after');
          }
        } else {
        //  console.log('API Response status not Success:', response?.status, response?.Status);
        }
      }
    });
  }

  fetchTrafficRevenueDistribution() {
    // Set revenue chart loading states
    this.isBeforeAuditRevenueChartLoading = true;
    this.isAfterAuditRevenueChartLoading = true;

    console.log('Fetching Traffic Revenue Distribution API...');
    
    this.apiService.getTrafficRevenueDistribution().pipe(
      timeout(10000),
      catchError(this.handleApiError.bind(this))
    ).subscribe({
      next: (response: any) => {
        console.log('Traffic Revenue Distribution API Response:', response);
        
        // Set loading states to false when data arrives
        this.isBeforeAuditRevenueChartLoading = false;
        this.isAfterAuditRevenueChartLoading = false;
        
        if (response && (response.status === 'Success' || response.Status === 'Success')) {
          // Process Before Audit Revenue by Class data
          const beforeData = response.BeforeAuditdata || response.beforeAuditdata || response.beforeauditdata || [];
          const afterData = response.AfterAuditGrid || response.afterAuditGrid || response.afterauditgrid || [];
          
          if (beforeData && beforeData.length > 0) {
            const beforeLabels: string[] = [];
            const beforeDataArr: number[] = [];
            
            beforeData.forEach((item: any) => {
              beforeLabels.push(item.ClassName || item.className || item.classname || '-');
beforeDataArr.push(Math.round(item.totalRevenue || item.TotalRevenue || item.totalrevenue || item.total_revenue || 0));
            });
            
            this.beforeAuditData.revenueByClass.labels = beforeLabels;
            this.beforeAuditData.revenueByClass.data = beforeDataArr;
            
            console.log('Before Audit Revenue Updated:', this.beforeAuditData.revenueByClass);
            
            // Update Revenue chart for Before Audit
            this.updateRevenueChart('before');
          }
          
          // Process After Audit Revenue by Class data
          if (afterData && afterData.length > 0) {
            const afterLabels: string[] = [];
            const afterDataArr: number[] = [];
            
            afterData.forEach((item: any) => {
              afterLabels.push(item.ClassName || item.className || item.classname || '-');
afterDataArr.push(Math.round(item.totalRevenue || item.TotalRevenue || item.totalrevenue || item.total_revenue || 0));
            });
            
            this.afterAuditData.revenueByClass.labels = afterLabels;
            this.afterAuditData.revenueByClass.data = afterDataArr;
            
            console.log('After Audit Revenue Updated:', this.afterAuditData.revenueByClass);
            
            // Update Revenue chart for After Audit
            this.updateRevenueChart('after');
          }
        } else {
          console.log('Revenue API Response status not Success:', response?.status, response?.Status);
        }
      }
    });
  }

  

  // Update Volume by Class chart data
  updateVolumeChart(section: string) {
    const elementId = section === 'after' ? '#volumeChartAfter' : '#volumeChart';
    const element = this.el.nativeElement.querySelector(elementId);
    
    if (!element) {
    // console.log('Volume chart element not found:', elementId);
      return;
    }
    
    // Find the chart instance that matches this element
    let chartInstance = null;
    for (let i = 0; i < this.chartInstances.length; i++) {
      const chartEl = this.chartInstances[i]?.el;
      if (chartEl && chartEl === element) {
        chartInstance = this.chartInstances[i];
        break;
      }
    }
    
    if (chartInstance) {
      const data = section === 'after' ? this.afterAuditData : this.beforeAuditData;
      
      
      
      // Update both series and xaxis categories for horizontal bar chart
      chartInstance.updateOptions({
        xaxis: {
          categories: data.volumeByClass.labels
        }
      }, false, true);
      
      chartInstance.updateSeries([{ 
        name: 'Volume', 
        data: data.volumeByClass.data 
      }], true);
    } else {
      
    }
  }

  // Update Revenue by Class chart data
  updateRevenueChart(section: string) {
    const chart = this.chartRefs.get(`revenue-${section}`);
    
    if (!chart) {
      console.error(`Revenue chart instance not found in chartRefs for section: ${section}`);
      return;
    }
    
    const data = section === 'after' ? this.afterAuditData : this.beforeAuditData;
    
    // Update both series and xaxis categories for vertical bar chart
    chart.updateOptions({
      xaxis: {
        categories: data.revenueByClass.labels
      }
    }, false, true);
    
    chart.updateSeries([{ 
      name: 'Revenue (Lakhs)', 
      data: data.revenueByClass.data 
    }], true);
    
    console.log(`✅ Revenue chart updated for ${section}:`, data.revenueByClass.data.slice(0, 3), '...');
  }

  // Update Transaction Status chart data
  updateTransactionChart(section: string) {
    const chartIndex = section === 'after' ? 3 : 2; // after has transaction chart at index 3, before at 2
    const chart = this.chartInstances[chartIndex];
    if (chart) {
      const data = section === 'after' ? this.afterAuditData : this.beforeAuditData;
      chart.updateSeries(data.transactionStatus.data, true);
    }
  }

  // Update Bank Upload chart data
  updateBankUploadChart(section: string) {
    const chartIndex = section === 'after' ? 8 : 7; // after has bank upload chart at index 8, before at 7
    const chart = this.chartInstances[chartIndex];
    if (chart) {
      const data = section === 'after' ? this.afterAuditData : this.beforeAuditData;
      chart.updateSeries([data.bankUpload.data.totalUploaded, data.bankUpload.data.pending], true);
    }
  }

  // Flag to track if charts have been initialized
  private chartsInitialized = false;

ngOnInit(): void {
    this.updateTime();
    this.timeInterval = setInterval(() => this.updateTime(), 1000);

    const savedTheme = localStorage.getItem("dashboardTheme");
    this.isDark = savedTheme === "dark";
    if (this.isDark) {
      this.renderer.addClass(document.body, "dark-theme");
    }
    this.updateThemeColors();
    this.updateThemeIcon();
    
    // Fetch all API data first (before chart initialization)
    // Then initialize charts in ngAfterViewInit with the fetched data
    this.fetchCardDetails();
    this.fetchTrafficMatchMetrics();
    this.fetchCleanAndBankUploadDetails();
    this.fetchHourlyTrafficTrends();
    
// Set all loading states to false after 1 second to show actual content
    // This ensures skeleton loaders show by default for 1 second
    setTimeout(() => {
      this.isSummaryCardsLoading = false;
      this.isTotalTrafficLoading = false;
      this.isBeforeTrafficLoading = false;
      this.isAfterTrafficLoading = false;
      this.isRevenueLoading = false;
      this.isCleanTransactionsLoading = false;
      this.isActiveAlertsLoading = false;
      this.isCriticalAlertsLoading = false;
      this.isBeforeAuditSystemHealthLoading = false;
      this.isBeforeAuditSensorFusionLoading = false;
      this.isBeforeAuditRevenueLoading = false;
      this.isBeforeAuditTemporalLoading = false;
      this.isBeforeAuditGantryDeviceLoading = false;
      this.isBeforeAuditLpuLatencyLoading = false;
      this.isBeforeAuditTrafficCountLoading = false;
      this.isBeforeAuditPlateMatchLoading = false;
      this.isBeforeAuditTransactionLoading = false;
      this.isBeforeAuditBankUploadLoading = false;
      this.isBeforeAuditRevenueChartLoading = false;
      this.isBeforeAuditVolumeChartLoading = false;
      this.isBeforeAuditHourlyTrendLoading = false;
      this.isBeforeAuditPeakHoursLoading = false;
      this.isAfterAuditSystemHealthLoading = false;
      this.isAfterAuditSensorFusionLoading = false;
      this.isAfterAuditRevenueLoading = false;
      this.isAfterAuditTemporalLoading = false;
      this.isAfterAuditGantryDeviceLoading = false;
      this.isAfterAuditLpuLatencyLoading = false;
      this.isAfterAuditTrafficCountLoading = false;
      this.isAfterAuditPlateMatchLoading = false;
      this.isAfterAuditTransactionLoading = false;
      this.isAfterAuditBankUploadLoading = false;
      this.isAfterAuditRevenueChartLoading = false;
      this.isAfterAuditVolumeChartLoading = false;
      this.isAfterAuditHourlyTrendLoading = false;
      this.isAfterAuditPeakHoursLoading = false;
      
      // Re-initialize popup after skeleton loading completes
      this.initPopup();
      
      this.cdr.detectChanges();
    }, 1000);
  }

ngAfterViewInit(): void {
    this.initStatCardsAnimations();
    this.initAnimations();
    this.initAllCharts();
    this.adjustStatColumns();
    this.animateProgressBars();
    // Adjust grid columns based on visible cards
    setTimeout(() => this.adjustStatsGrid(), 100);
    
    // Fetch Traffic Volume Distribution after charts are initialized
    setTimeout(() => {
      this.fetchTrafficVolumeDistribution();
    }, 1000);

    // Fetch Traffic Revenue Distribution after charts are initialized
    setTimeout(() => {
      this.fetchTrafficRevenueDistribution();
    }, 300);
  }

  // Adjust stats grid columns based on visible cards
  adjustStatsGrid() {
    const statsGrids = this.el.nativeElement.querySelectorAll('.stats-grid');
    statsGrids.forEach((grid: HTMLElement) => {
      const visibleCards = grid.querySelectorAll('.stat-card:not([hidden])');
      const count = visibleCards.length;
      
      if (count === 3) {
        grid.style.gridTemplateColumns = 'repeat(3, 1fr)';
      } else if (count === 2) {
        grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
      } else if (count === 1) {
        grid.style.gridTemplateColumns = '1fr';
      } else {
        grid.style.gridTemplateColumns = 'repeat(4, 1fr)';
      }
    });
  }

  ngOnDestroy(): void {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
    this.renderer.removeClass(document.body, "dark-theme");
    this.chartInstances.forEach(chart => {
      if (chart && typeof chart.destroy === 'function') {
        chart.destroy();
      }
    });
    this.popupUnlisten.forEach(unlisten => unlisten());
    this.timeouts.forEach(t => clearTimeout(t));
    this.intervals.forEach(i => clearInterval(i));
  }

  adjustStatColumns() {
    const statRow = this.el.nativeElement.querySelector('.stat-row');
    if (!statRow) return;
    const visibleCols = statRow.querySelectorAll(".stat-col:not([hidden])");
    const count = visibleCols.length;

    visibleCols.forEach((col: Element) => {
        col.classList.remove("col-lg-3", "col-lg-4", "col-lg-6", "col-lg-12", "col-md-6", "col-md-4", "col-12");
    });

    let newClass = '';
    let mdClass = '';

    if (count >= 4) {
        newClass = "col-lg-3";
        mdClass = "col-md-6";
    }
    else if (count === 3) {
        newClass = "col-lg-4";
        mdClass = "col-md-4";
    }
    else if (count === 2) {
        newClass = "col-lg-6";
        mdClass = "col-md-6";
    }
    else if (count === 1) {
        newClass = "col-lg-12";
        mdClass = "col-12";
    }

    if (newClass) {
        visibleCols.forEach((col: Element) => {
            col.classList.add(newClass);
            if (mdClass) col.classList.add(mdClass);
            col.classList.add("col-12");
        });
    }
  }

  updateTime() {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
    };
    this.currentTime = now.toLocaleString('en-US', options);
  }

  animateCircle(circle: SVGElement, percentText: HTMLElement) {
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

  animateProgressBar(bar: HTMLElement) {
    const width = bar.getAttribute('data-width');
    this.timeouts.push(setTimeout(() => { bar.style.width = width || '0'; }, 300));
  }

  initAnimations() {
    this.el.nativeElement.querySelectorAll(".circle-progress").forEach((circle: SVGElement) => {
        const percentText = circle.closest('.circle-wrap')?.querySelector('.percent-text');
        if(percentText) this.animateCircle(circle, percentText as HTMLElement);
    });
    this.el.nativeElement.querySelectorAll(".progress-bar-custom").forEach((bar: HTMLElement) => this.animateProgressBar(bar));
  }

  refreshDashboard() {
    // 1. Cleanup existing charts and timers
    this.chartInstances.forEach(chart => {
      if (chart && typeof chart.destroy === 'function') {
        chart.destroy();
      }
    });
    this.chartInstances = [];
    this.timeouts.forEach(t => clearTimeout(t));
    this.timeouts = [];
    this.intervals.forEach(i => clearInterval(i));
    this.intervals = [];

    // 2. Reset UI elements for re-animation
    const cards = this.el.nativeElement.querySelectorAll('.stat-card');
    cards.forEach((card: HTMLElement) => card.classList.remove('animate-in'));
    const bars = this.el.nativeElement.querySelectorAll(".progress-bar-fill");
    bars.forEach((bar: HTMLElement) => bar.style.width = '0');
    // Also reset gantry device progress bars
    const gantryBars = this.el.nativeElement.querySelectorAll(".device-progress .progress-fill");
    gantryBars.forEach((bar: HTMLElement) => bar.style.width = '0');

    // 3. Re-initialize after a short delay
    setTimeout(() => {
      this.initStatCardsAnimations();
      this.initAnimations();
      this.initAllCharts();
      this.animateProgressBars();
      this.adjustStatsGrid();
    }, 100);
  }

  animateStatCards() {
    const cards = this.el.nativeElement.querySelectorAll('.stat-card');
    cards.forEach((card: HTMLElement, index: number) => {
        this.timeouts.push(setTimeout(() => {
            card.classList.add('animate-in');
        }, index * 150));
    });
  }

  animateCountUp(element: HTMLElement, target: number, duration = 1500) {
    const prefix = element.dataset['prefix'] || '';
    const suffix = element.dataset['suffix'] || '';
    const isDecimal = target % 1 !== 0;
    const start = 0;
    const startTime = performance.now();

    const update = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const current = start + (target - start) * easeProgress;

        if (isDecimal) {
            element.textContent = prefix + current.toFixed(1) + suffix;
        } else {
            element.textContent = prefix + Math.floor(current).toLocaleString() + suffix;
        }

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            if (isDecimal) {
                element.textContent = prefix + target + suffix;
            } else {
                element.textContent = prefix + target.toLocaleString() + suffix;
            }
        }
    }
    requestAnimationFrame(update);
  }

  initStatCardsAnimations() {
    this.animateStatCards();
    const statValues = this.el.nativeElement.querySelectorAll('.stat-value[data-count]');
    statValues.forEach((el: HTMLElement, index: number) => {
        const target = parseFloat(el.dataset['count'] || '0');
        this.timeouts.push(setTimeout(() => {
            this.animateCountUp(el, target);
        }, 300 + (index * 150)));
    });
  }

  toggleTheme() {
    if (document.body.classList.contains("dark-theme")) {
      this.renderer.removeClass(document.body, "dark-theme");
      localStorage.setItem("dashboardTheme", "light");
      this.isDark = false;
    } else {
      this.renderer.addClass(document.body, "dark-theme");
      localStorage.setItem("dashboardTheme", "dark");
      this.isDark = true;
    }
    this.updateThemeIcon();
    this.updateChartTheme();
  }

  updateThemeIcon() {
    const icon = this.el.nativeElement.querySelector("#themeIcon");
    const isDark = document.body.classList.contains("dark-theme");
    if (icon) {
      icon.classList.toggle("fa-moon", !isDark);
      icon.classList.toggle("fa-sun", isDark);
    }
  }

  updateThemeColors() {
    this.textColor = this.isDark ? '#cbd5e1' : '#64748b';
    this.gridColor = this.isDark ? '#334155' : '#e2e8f0';
  }

  updateChartTheme() {
    this.updateThemeColors();
    
    // Update all chart instances with new theme
    this.chartInstances.forEach((chart: any) => {
      if (chart && typeof chart.updateOptions === 'function') {
        chart.updateOptions({
          chart: {
            background: 'transparent'
          },
          theme: {
            mode: this.isDark ? 'dark' : 'light'
          },
          xaxis: {
            labels: {
              style: {
                colors: this.textColor
              }
            },
            axisBorder: {
              color: this.gridColor
            },
            axisTicks: {
              color: this.gridColor
            }
          },
          yaxis: {
            labels: {
              style: {
                colors: this.textColor
              }
            }
          },
          grid: {
            borderColor: this.gridColor
          },
          legend: {
            labels: {
              colors: this.textColor
            }
          }
        });
      }
    });
  }

initPopup() {
    const cardBefore = this.el.nativeElement.querySelector("#criticalIssuesLink");
    const cardAfter = this.el.nativeElement.querySelector("#criticalIssuesLinkAfter");
    const popup = this.el.nativeElement.querySelector("#criticalPopup");
    const closePopup = this.el.nativeElement.querySelector("#closePopup");
    const closeBtn = this.el.nativeElement.querySelector("#closeBtn");

    if (!popup || !closePopup || !closeBtn) { return; }

    const showPopup = () => {
      // Show 2-second skeleton loader when popup opens
      this.isCriticalAlertsLoading = true;
      this.cdr.detectChanges();
      
      // After 2 seconds, hide skeleton loader and show actual data
      setTimeout(() => {
        this.isCriticalAlertsLoading = false;
        this.cdr.detectChanges();
      }, 500);
      
      popup.classList.add("active");
    };
    const hidePopup = () => popup.classList.remove("active");

    // Handle Before Audit button
    if (cardBefore) {
      this.popupUnlisten.push(
        this.renderer.listen(cardBefore, "click", showPopup)
      );
    }

    // Handle After Audit button
    if (cardAfter) {
      this.popupUnlisten.push(
        this.renderer.listen(cardAfter, "click", showPopup)
      );
    }

    this.popupUnlisten.push(
      this.renderer.listen(closePopup, "click", hidePopup)
    );
    this.popupUnlisten.push(
      this.renderer.listen(closeBtn, "click", hidePopup)
    );
    this.popupUnlisten.push(
      this.renderer.listen(popup, "click", (e: MouseEvent) => {
        if (e.target === popup) { hidePopup(); }
      })
    );
    this.popupUnlisten.push(
      this.renderer.listen(document, "keydown", (e: KeyboardEvent) => {
        if (e.key === "Escape") { hidePopup(); }
      })
    );
  }

  animateProgressBars() {
    const bars = this.el.nativeElement.querySelectorAll(".progress-bar-fill");
    bars.forEach((bar: HTMLElement, index: number) => {
        const width = bar.getAttribute("data-width");
        this.timeouts.push(setTimeout(() => {
            bar.style.width = width || '0';
        }, 200 + (index * 150)));
    });
    
    // Also animate gantry device progress bars
    const gantryBars = this.el.nativeElement.querySelectorAll(".device-progress .progress-fill");
    gantryBars.forEach((bar: HTMLElement, index: number) => {
        const width = bar.getAttribute("data-width");
        this.timeouts.push(setTimeout(() => {
            bar.style.width = (width || '0') + '%';
        }, 300 + (index * 200)));
    });
  }

  getGantryDeviceProgress(device: any): number {
    return device.total > 0 ? Math.round((device.online / device.total) * 100) : 0;
  }

  getGantryDeviceStatusClass(device: any): string {
    if (device.online === 0 && device.offline > 0) return 'danger';
    if (device.online > device.offline) return 'success';
    return 'warning';
  }

  getCriticalAlertPriorityClass(priority: string): string {
    switch (priority) {
      case 'Critical': return 'badge-danger';
      case 'High': return 'badge-warning';
      case 'Medium': return 'badge-info';
      default: return 'badge-muted';
    }
  }

  // Format downTime to display as day-month-year hour:minute:second
  formatDownTime(dateStr: string): string {
    if (!dateStr) return '-';
    
    try {
      // Handle ISO format: 2026-01-22T10:30:00
      const formatted = dateStr.replace('T', ' ');
      const datePart = formatted.split(' ')[0];
      const timePart = formatted.split(' ')[1];
      
      if (datePart && timePart) {
        // Convert from yyyy-mm-dd to dd-mm-yyyy
        const parts = datePart.split('-');
        if (parts.length === 3) {
          const day = parts[2];
          const month = parts[1];
          const year = parts[0];
          return `${day}-${month}-${year} ${timePart}`;
        }
      }
      return formatted;
    } catch {
      return dateStr;
    }
  }

  private handleApiError(error: any) {
  //  console.error('Dashboard API Error/No Response:', error);
  //  console.log('API timeout/no response detected. Logging out user.');
    
    // Show toast notification
    this.toastService.error('API request timed out or failed. Redirecting to login...', 2000);
    
    // Logout after brief delay to show toast
    setTimeout(() => {
      this.authService.logout(); // Clears session storage and redirects to login
    }, 2200);
    
    return EMPTY;
  }

  private getBaseChartOptions(): ApexCharts.ApexOptions {
    return {
      chart: {
        background: 'transparent',
        toolbar: {
          show: false
        },
        zoom: {
          enabled: false
        },
        selection: {
          enabled: false
        },
        events: {
          dataPointSelection: function() { return false; },
          markerClick: function() { return false; },
          selection: function() { return false; }
        },
        animations: {
          enabled: true,
          speed: 800,
          animateGradually: {
            enabled: true,
            delay: 150
          },
          dynamicAnimation: {
            enabled: true,
            speed: 350
          }
        },
        fontFamily: 'Inter, sans-serif'
      },
      theme: {
        mode: this.isDark ? 'dark' : 'light'
      },
      colors: ['#2563eb', '#06b6d4'],
      grid: {
        borderColor: this.gridColor,
        strokeDashArray: 4,
        xaxis: {
          lines: {
            show: false
          }
        }
      },
      xaxis: {
        labels: {
          style: {
            colors: this.textColor,
            fontSize: '11px'
          }
        },
        axisBorder: {
          color: this.gridColor
        },
        axisTicks: {
          color: this.gridColor
        }
      },
      yaxis: {
        labels: {
          style: {
            colors: this.textColor,
            fontSize: '11px'
          }
        }
      },
      legend: {
        labels: {
          colors: this.textColor
        },
        fontSize: '12px',
        markers: {
          size: 8,
          shape: 'circle'
        }
      },
      tooltip: {
        theme: this.isDark ? 'dark' : 'light',
        style: {
          fontSize: '12px'
        }
      }
    };
  }

  initAllCharts() {
    // Initialize charts for Before Audit section
    this.initLPUChart('before');
    this.initTrafficCountChart('before');
    this.initPlateMatchChart('before');
    this.initTransactionChart('before');
    this.initRevenueChart('before');
    this.initVolumeChart('before');
    this.initHourlyTrendChart('before');
    this.initPeakHoursChart('before');
    this.initBankUploadChart('before');

    // Initialize charts for After Audit section
    this.initLPUChart('after');
    this.initTrafficCountChart('after');
    this.initPlateMatchChart('after');
    this.initTransactionChart('after');
    this.initRevenueChart('after');
    this.initVolumeChart('after');
    this.initHourlyTrendChart('after');
    this.initPeakHoursChart('after');
    this.initBankUploadChart('after');
  }

  private getDataForSection(section: string) {
    return section === 'after' ? this.afterAuditData : this.beforeAuditData;
  }

  initLPUChart(section: string = 'before') {
    const elementId = section === 'after' ? '#lpuLatencyChartAfter' : '#lpuLatencyChart';
    const element = this.el.nativeElement.querySelector(elementId);
    if (!element) return;

    const data = this.getDataForSection(section);
    const mainData = data.lpuLatency.datasets[0];
    const backupData = data.lpuLatency.datasets[1];
    const colors = section === 'after' ? ['#10b981', '#06b6d4'] : ['#3b82f6', '#06b6d4'];

    const options: any = {
      ...this.getBaseChartOptions(),
      chart: {
        ...this.getBaseChartOptions().chart,
        type: 'radar',
        height: 280,
        sparkline: { enabled: false },
        toolbar: { show: false },
        animations: {
          enabled: true,
          speed: 900,
          animateGradually: { enabled: true, delay: 150 },
          dynamicAnimation: { enabled: true, speed: 400 }
        }
      },
      series: [
        { name: 'LPU-01 (Main)', data: mainData.data },
        { name: 'LPU-02 (Backup)', data: backupData.data }
      ],
      xaxis: {
        ...this.getBaseChartOptions().xaxis,
        categories: data.lpuLatency.labels
      },
      colors: colors,
      stroke: {
        curve: 'smooth',
        width: 2,
        show: true
      },
      fill: {
        opacity: 0.2
      },
      markers: {
        size: 4,
        strokeWidth: 0,
        hover: { size: 6 }
      },
      legend: {
        position: 'bottom',
        horizontalAlign: 'center',
        floating: true,
        offsetY: 10,
        markers: { size: 7, shape: 'circle', offsetX: -5 }
      },
      dataLabels: { enabled: false },
      plotOptions: {
        radar: {
          polygons: {
            strokeColors: this.gridColor,
            connectorColors: this.gridColor,
            fill: { colors: ['transparent', 'transparent'] }
          }
        }
      },
      yaxis: {
        min: 0,
        max: 200
      }
    };

    const chart = new ApexCharts(element, options);
    chart.render();
    this.chartInstances.push(chart);
  }

  initTrafficCountChart(section: string = 'before') {
    const elementId = section === 'after' ? '#trafficCountChartAfter' : '#trafficCountChart';
    const element = this.el.nativeElement.querySelector(elementId);
    if (!element) return;

    const data = this.getDataForSection(section);
    const trafficData = data.trafficCountByDevice;

    const options: any = {
      ...this.getBaseChartOptions(),
      chart: {
        ...this.getBaseChartOptions().chart,
        type: 'bar',
        height: 240,
        toolbar: { show: false },
        sparkline: { enabled: false }
      },
      series: [{
        name: 'Vehicle Count',
        data: trafficData.data
      }],
      xaxis: {
        categories: trafficData.labels,
        labels: {
          style: {
            colors: this.textColor,
            fontSize: '11px'
          }
        }
      },
      colors: trafficData.colors,
      plotOptions: {
        bar: {
          borderRadius: 10,
          columnWidth: '50%',
          distributed: true,
          dataLabels: {
            position: 'top'
          }
        }
      },
      dataLabels: {
        enabled: true,
        formatter: (val: number) => val.toLocaleString(),
        offsetY: -18,
        style: {
          fontSize: '11px',
          fontWeight: 600,
          colors: [this.isDark ? '#e2e8f0' : '#1e293b']
        }
      },
      grid: {
        ...this.getBaseChartOptions().grid,
        padding: { top: 10, bottom: 20, left: 10, right: 10 }
      },
      yaxis: {
        labels: {
          style: {
            colors: this.textColor
          },
          formatter: (val: number) => val.toLocaleString()
        }
      },
      tooltip: {
        enabled: true,
        theme: this.isDark ? 'dark' : 'light',
        style: {
          fontSize: '12px'
        },
        fixed: {
          enabled: true,
          position: 'topLeft',
          offsetX: 0,
          offsetY: 0
        },
        x: {
          show: true
        },
        y: {
          formatter: (val: number) => val.toLocaleString()
        }
      },
      legend: {
        show: false
      }
    };

    const chart = new ApexCharts(element, options);
    chart.render();
    this.chartInstances.push(chart);
  }

  initPlateMatchChart(section: string = 'before') {
    const elementId = section === 'after' ? '#plateMatchChartAfter' : '#plateMatchChart';
    const element = this.el.nativeElement.querySelector(elementId);
    if (!element) return;

    const data = this.getDataForSection(section);
    const plateMatchData = data.plateMatchEfficiency;

    const options: any = {
      ...this.getBaseChartOptions(),
      chart: {
        ...this.getBaseChartOptions().chart,
        type: 'radialBar',
        height: 275,
        sparkline: { enabled: false },
        toolbar: { show: false }
      },
      series: plateMatchData.data,
      colors: plateMatchData.colors,
      labels: plateMatchData.labels,
      plotOptions: {
        radialBar: {
          startAngle: -135,
          endAngle: 135,
          hollow: {
            margin: 15,
            size: '20%',
            background: 'transparent',
            image: undefined,
            dropShadow: {
              enabled: true,
              top: 3,
              left: 0,
              blur: 4,
              opacity: 0.25
            }
          },
          track: {
            background: this.gridColor,
            opacity: 0.25,
            strokeWidth: '100%',
            startAngle: -135,
            endAngle: 135
          },
          dataLabels: {
            name: { show: false },
            value: { show: false }
          }
        }
      },
      fill: {
        type: 'gradient',
        gradient: {
          shade: 'dark',
          type: 'horizontal',
          shadeIntensity: 0.5,
          gradientToColors: ['#14b8a6'],
          inverseColors: false,
          stops: [0, 100]
        }
      },
      stroke: {
        lineCap: 'round'
      },
      legend: { show: true, position: 'bottom', horizontalAlign: 'center',markers: { size: 7, shape: 'circle', offsetX: -5 } },
      tooltip: { enabled: true }
    };

    const chart = new ApexCharts(element, options);
    chart.render();
    this.chartInstances.push(chart);
  }

  initTransactionChart(section: string = 'before') {
    const elementId = section === 'after' ? '#transactionChartAfter' : '#transactionChart';
    const element = this.el.nativeElement.querySelector(elementId);
    if (!element) return;

    const data = this.getDataForSection(section);

    const options: any = {
      ...this.getBaseChartOptions(),
      chart: {
        ...this.getBaseChartOptions().chart,
        type: 'donut',
        height: 230,
        sparkline: { enabled: false },
        toolbar: { show: false }
      },
      series: data.transactionStatus.data,
      labels: data.transactionStatus.labels,
      colors: data.transactionStatus.colors,
      plotOptions: {
        pie: {
          donut: {
            size: '50%',
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: '12px',
                fontWeight: 600,
                color: this.textColor,
                offsetY: -10
              },
              value: {
                show: true,
                fontSize: '18px',
                fontWeight: 700,
                color: this.textColor,
                offsetY: 5,
                formatter: (val: any) => String(val)
              },
              total: {
                show: true,
                showAlways: true,
                label: 'Total',
                fontSize: '12px',
                fontWeight: 600,
                color: this.textColor,
                formatter: (w: any) => {
                  const total = w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0);
                  return total.toLocaleString();
                }
              }
            }
          },
          expandOnClick: false
        }
      },
      legend: {
        position: 'bottom',
        horizontalAlign: 'center',
        floating: false,
        offsetY: 10,
        markers: { size: 8, shape: 'circle', offsetX: -3 },
        itemMargin: { horizontal: 12, vertical: 4 },
        fontSize: '12px',
        labels: {
          colors: this.textColor
        }
      },
      stroke: {
        show: true,
        width: 3,
        colors: [this.isDark ? '#1e293b' : '#ffffff']
      },
      dataLabels: { enabled: false },
      tooltip: {
        ...this.getBaseChartOptions().tooltip,
        y: { formatter: (val: any) => val.toLocaleString() }
      }
    };

    const chart = new ApexCharts(element, options);
    chart.render();
    this.chartInstances.push(chart);
  }

  initRevenueChart(section: string = 'before') {
    const elementId = section === 'after' ? '#revenueChartAfter' : '#revenueChart';
    const element = this.el.nativeElement.querySelector(elementId);
    if (!element) return;

    const data = this.getDataForSection(section);
    const colors = section === 'after' ? ['#10b981', '#14b8a6', '#f97316', '#22c55e', '#8b5cf6'] : ['#3b82f6', '#14b8a6', '#f97316', '#22c55e', '#8b5cf6'];

    const options: any = {
      ...this.getBaseChartOptions(),
      chart: {
        ...this.getBaseChartOptions().chart,
        type: 'bar',
        height: 260,
        sparkline: { enabled: false },
        toolbar: { show: false },
        animations: {
          enabled: true,
          speed: 800,
          animateGradually: { enabled: true, delay: 100 },
          dynamicAnimation: { enabled: true, speed: 350 }
        }
      },
      series: [{
        name: 'Revenue (Lakhs)',
        data: data.revenueByClass.data
      }],
      xaxis: {
        ...this.getBaseChartOptions().xaxis,
        categories: data.revenueByClass.labels
      },
      colors: colors,
      plotOptions: {
        bar: {
          borderRadius: 16,
          columnWidth: '50%',
          distributed: false,
          dataLabels: {
            position: 'top'
          },
          isFunnel: false
        }
      },
      dataLabels: {
        enabled: true,
        formatter: (val: any) => '₹' + Math.round(val),
        style: {
          fontSize: '11px',
          fontWeight: 700,
          colors: [this.isDark ? '#e2e8f0' : '#1e293b']
        },
        offsetY: -25
      },
      legend: { show: false },
      grid: {
        ...this.getBaseChartOptions().grid,
        padding: { top: 20, bottom: 10 }
      },
      tooltip: {
        ...this.getBaseChartOptions().tooltip,
        y: {
          formatter: (val: any) => '₹ ' + Math.round(val)
        }
      }
    };

    const chart = new ApexCharts(element, options);
    chart.render();
    this.chartRefs.set(`revenue-${section}`, chart);
    this.chartInstances.push(chart);
  }

 initVolumeChart(section: string = 'before') {

  const elementId = section === 'after' ? '#volumeChartAfter' : '#volumeChart';
  const element = this.el.nativeElement.querySelector(elementId);
  if (!element) return;

  const data = this.getDataForSection(section);
  const primaryColor = section === 'after' ? '#10b981' : '#3b82f6';

  const options: any = {
    chart: {
      type: 'bar',
      height: 320,
      toolbar: { show: false },
     
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 900
      }
    },

    series: [{
      name: 'Vehicle Volume',
      data: data.volumeByClass.data
    }],

    xaxis: {
      categories: data.volumeByClass.labels,
      labels: {
        style: {
          colors: this.textColor,
          fontSize: '13px',
          fontWeight: 500
        }
      }
    },

    yaxis: {
      labels: {
        style: {
          colors: this.textColor,
          fontSize: '13px',
          fontWeight: 500
        }
      }
    },

    plotOptions: {
  bar: {
    horizontal: true,
    barHeight: '40%',
    borderRadius: 10
  }
},

markers: {
  size: 8,
  colors: ['#fff'],
  strokeColors: primaryColor,
  strokeWidth: 4
},

    fill: {
      type: 'gradient',
      gradient: {
        shade: 'light',
        type: 'horizontal',
        shadeIntensity: 0.3,
        gradientToColors: [primaryColor],
        opacityFrom: 0.9,
        opacityTo: 1,
        stops: [0, 100]
      }
    },

    colors: [primaryColor],

    grid: {
      borderColor: this.gridColor,
      strokeDashArray: 4,
      padding: {
        left: 10,
        right: 10
      }
    },

   tooltip: {
  theme: 'light',
  style: {
    fontSize: '12px'
  }
},

    states: {
      hover: {
        filter: {
          type: 'lighten',
          value: 0.15
        }
      }
    },

    dataLabels: {
      enabled: true
    }
  };

  const chart = new ApexCharts(element, options);
  chart.render();
  this.chartInstances.push(chart);
}

  initHourlyTrendChart(section: string = 'before') {
    const elementId = section === 'after' ? '#hourlyTrendChartAfter' : '#hourlyTrendChart';
    const element = this.el.nativeElement.querySelector(elementId);
    if (!element) return;

    const key = `${elementId.replace('#', '')}-${section}`;
   // console.log('📈 Creating hourly trend chart:', key);

    const data = this.getDataForSection(section);
    let trafficData = data.hourlyTrafficTrend;
    if (!trafficData.datasets || !trafficData.datasets[0]) {
   //   console.warn('HourlyTrafficTrend data not ready:', section);
      trafficData = { 
        labels: data.hourlyTrafficTrend?.labels || ['6AM', '7AM', '8AM', '9AM', '10AM', '11AM', '12PM', '1PM', '2PM', '3PM', '4PM', '5PM'],
        datasets: [{ data: [] }] 
      };
    }
    const chartColor = section === 'after' ? '#10b981' : '#3b82f6';

    const chartData = trafficData.datasets[0].data;
    const chartLabels = trafficData.labels || data.hourlyTrafficTrend.labels || [];

   // console.log('📊 Initial chart data:', chartData.slice(0, 3), '...');

    const options: any = {
      ...this.getBaseChartOptions(),
      chart: {
        ...this.getBaseChartOptions().chart,
        type: 'line',
        height: 260,
        sparkline: { enabled: false },
        toolbar: {
          show: true,
          tools: {
            download: false,
            selection: false,
            zoom: false,
            zoomin: false,
            zoomout: false,
            pan: false,
            reset: false
          }
        },
        animations: {
          enabled: true,
          speed: 1000,
          animateGradually: { enabled: true, delay: 150 },
          dynamicAnimation: { enabled: true, speed: 400 }
        }
      },
      series: [
        { name: 'Traffic Volume', data: chartData },
        
      ],
      xaxis: {
        ...this.getBaseChartOptions().xaxis,
        categories: chartLabels
      },
      colors: [chartColor],
      stroke: {
        curve: 'smooth',
        width: 4,
        lineCap: 'round',
        dashArray: 0
      },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.4,
          opacityTo: 0.05,
          stops: [0, 90, 100],
          shade: 'light'
        }
      },
      markers: {
        size: 6,
        strokeWidth: 0,
        strokeColors: '#fff',
        hover: {
          size: 8,
          sizeOffset: 3
        }
      },
      legend: {
        position: 'bottom',
        horizontalAlign: 'center',
        floating: true,
        offsetY: 15,
        markers: { size: 7, shape: 'circle', offsetX: -5 }
      },
      dataLabels: { enabled: true },
      grid: {
        ...this.getBaseChartOptions().grid,
        padding: { top: 10, bottom: 10 }
      },
      tooltip: {
        ...this.getBaseChartOptions().tooltip,
        shared: true,
        intersect: false,
        y: {
          formatter: (val: any) => val.toLocaleString()
        }
      }
    };

    const chart = new ApexCharts(element, options);
    chart.render();
    this.chartInstances.push(chart);
    
    // Store reliable chart reference
    this.chartRefs.set(key, chart);
  //  console.log('✅ Stored chart reference:', key);
  }

   initPeakHoursChart(section: 'before' | 'after') {

  const elementId =
    section === 'after'
      ? '#heatmapChartAfter'
      : '#heatmapChart';

  const element = this.el.nativeElement.querySelector(elementId);
  if (!element) return;

  const data =
    section === 'after'
      ? this.afterAuditData
      : this.beforeAuditData;

  const heatmapSeries = data.peakHours.lanes.map(lane => ({
    name: lane.name,
    data: lane.data
  }));

  const options: any = {
    chart: {
      type: 'heatmap',
      height: 320,
      toolbar: { show: false }
    },

    series: heatmapSeries,

    xaxis: {
      categories: data.peakHours.hours,
      title: { text: 'Hour of Day' }
    },

    dataLabels: {
      enabled: false
    },

    plotOptions: {
      heatmap: {
        shadeIntensity: 0.6,
        radius: 0,
        colorScale: {
          ranges: [
            { from: 0, to: 20, color: '#58edf5', name: 'Low' },
            { from: 21, to: 40, color: '#90CAF9', name: 'Medium' },
            { from: 41, to: 60, color: '#42A5F5', name: 'High' },
            { from: 61, to: 80, color: '#1E88E5', name: 'Very High' },
            { from: 81, to: 100, color: '#0D47A1', name: 'Peak' }
          ]
        }
      }
    },
 legend: {
        position: 'bottom',
        horizontalAlign: 'center',
        floating: true,
        offsetY: 35,
        markers: { size: 7, shape: 'circle', offsetX: -5 }
      },
    tooltip: {
      y: {
        formatter: (val: number) => `${val} vehicles`
      }
    }
  };

  const chart = new ApexCharts(element, options);
  chart.render();

  this.chartInstances.push(chart);
}


  // Donut Chart for Bank Upload
  initBankUploadChart(section: string = 'before') {
    const elementId = section === 'after' ? '#bankuploadtransactionChartAfter' : '#bankuploadtransactionChart';
    const element = this.el.nativeElement.querySelector(elementId);
    if (!element) return;

    const data = this.getDataForSection(section);
    const bankData = data.bankUpload;

    const options: any = {
      ...this.getBaseChartOptions(),
      chart: {
        ...this.getBaseChartOptions().chart,
        type: 'donut',
        height: 280,
        sparkline: { enabled: false },
        toolbar: { show: false },
        animations: {
          enabled: true,
          speed: 900,
          animateGradually: { enabled: true, delay: 150 },
          dynamicAnimation: { enabled: true, speed: 400 }
        }
      },
      series: [bankData.data.totalUploaded, bankData.data.pending],
      labels: ['Uploaded', 'Pending'],
      colors: [bankData.colors[1], bankData.colors[2]], // Green for uploaded, Yellow for pending
      plotOptions: {
        pie: {
          donut: {
            size: '90%',
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: '14px',
                fontWeight: 600,
                color: this.textColor,
                offsetY: -10
              },
              value: {
                show: true,
                fontSize: '12px',
                fontWeight: 700,
                color: this.textColor,
                offsetY: 5,
                formatter: (val: any) => val.toLocaleString()
              },
              total: {
                show: true,
                showAlways: true,
                label: 'Total Transactions',
                fontSize: '12px',
                fontWeight: 600,
                color: this.textColor,
                formatter: (w: any) => {
                  const total = w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0);
                  return total.toLocaleString();
                }
              }
            }
          },
          expandOnClick: false,
          offsetX: 0,
          offsetY: 0
        }
      },
      legend: {
        show: true,
        position: 'bottom',
        horizontalAlign: 'center',
        floating: false,
        offsetY: 10,
        markers: { size: 7, shape: 'circle', offsetX: -5 },
        itemMargin: { horizontal: 12, vertical: 4 },
        labels: {
          colors: this.textColor
        }
      },
      stroke: {
        show: true,
        width: 3,
        colors: [this.isDark ? '#1e293b' : '#ffffff']
      },
      dataLabels: {
        enabled: true,
        formatter: (val: number) => val.toLocaleString() + '%',
        style: {
          fontSize: '12px',
          fontWeight: 700,
          colors: ['#1e293b', '#1e293b']
        },
        dropShadow: {
          enabled: true,
          top: 0,
          left: 1,
          blur: 2,
          opacity: 0.3
        }
      },
      grid: {
        ...this.getBaseChartOptions().grid,
        padding: { top: 20, bottom: 10, left: 20, right: 20 },
        borderColor: this.gridColor
      },
      tooltip: {
        theme: this.isDark ? 'dark' : 'light',
        y: {
          formatter: (val: number) => val.toLocaleString() 
        }
      },
      fill: {
        opacity: 1
      }
    };

    const chart = new ApexCharts(element, options);
    chart.render();
    this.chartInstances.push(chart);
  }
}

