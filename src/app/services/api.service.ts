import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.baseUrl;

  constructor(private http: HttpClient) {}

  login(userId: string, password: string): Observable<any> {
    // Encode credentials as Base64 (format: userId:password)
    const credentials = btoa(`${userId}:${password}`);
    
    return this.http.post(`${this.baseUrl}/MLFF/v1/MUserLogin?credentials=${credentials}`, null);
  }

  // Generic method for other API calls
  get(endpoint: string, params?: any): Observable<any> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        httpParams = httpParams.set(key, params[key]);
      });
    }
    return this.http.get(`${this.baseUrl}${endpoint}`, { params: httpParams });
  }

  post(endpoint: string, body: any, params?: any): Observable<any> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        httpParams = httpParams.set(key, params[key]);
      });
    }
    return this.http.post(`${this.baseUrl}${endpoint}`, body, { params: httpParams });
  }

  // Get All Card Details for Dashboard
  getAllCardDetails(): Observable<any> {
    return this.http.post(`${this.baseUrl}/MLFF/v1/GetAllCardDetails`, null);
  }

  // Get Traffic Match Metrics (Traffic Count by Device & Plate Matching Efficiency)
  getTrafficMatchMetrics(): Observable<any> {
    return this.http.post(`${this.baseUrl}/MLFF/v1/GetTrafficMatchMetrics`, null);
  }

  // Get Clean Transaction Status and Bank Upload Transaction Status
  getCleanAndBankUploadDetails(): Observable<any> {
    return this.http.post(`${this.baseUrl}/MLFF/v1/GetCleanandBankUploadDetails`, null);
  }

  // Get Traffic Volume Distribution (Volume by Class - Before & After Audit)
  getTrafficVolumeDistribution(): Observable<any> {
    return this.http.post(`${this.baseUrl}/MLFF/v1/GetAllTrafficvolumedistribution`, null);
  }
//  Get Traffic revenue Distribution (Revenue by Class - Before & After Audit)
getTrafficRevenueDistribution(): Observable<any> {
  return this.http.post(`${this.baseUrl}/MLFF/v1/GetAllTrafficRevenuedistribution`, null);
}
  // Get All Hourly Traffic Trends (Before/After Audit)
  getAllHourlyTrafficTrends(): Observable<any> {
    return this.http.post(`${this.baseUrl}/MLFF/v1/GetAllhourlytraffictrends`, null);
  }

  // Forgot Password
  forgotPassword(userId: string, mobile: string, password: string, verifyAction: 'VERIFY' | 'RESET'): Observable<any> {
    const formData = new FormData();
    formData.append('userId', userId);
    formData.append('mobile', mobile);
    formData.append('password', password);
    formData.append('action', verifyAction);
    return this.http.post(`${this.baseUrl}/MLFF/v1/MVerifyForgotPassword`, formData);
  }
}

