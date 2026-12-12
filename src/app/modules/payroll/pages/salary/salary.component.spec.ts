import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { async, ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { BsDatepickerModule } from 'ngx-bootstrap/datepicker';
import { BsDropdownModule } from 'ngx-bootstrap/dropdown';
import { ButtonsModule } from 'ngx-bootstrap/buttons';
import { TimepickerModule } from 'ngx-bootstrap/timepicker';
import { NgSelectModule } from '@ng-select/ng-select';
import { NEVER, of, Subject, throwError } from 'rxjs';
import { PayrollCycle, Salary, SitePayrollCycleSalary } from 'src/app/core/models/payroll';
import { ActivatedRoute } from '@angular/router';
import { ApplicationStateService } from 'src/app/core/services/application-state.service';
import { ElectronService } from 'ngx-electron';
import { NgxSmartModalService } from 'ngx-smart-modal';
import { PayrollService } from 'src/app/core/services/payroll.service';
import { SiteService } from 'src/app/core/services/site.service';
import { SpinnerHelper } from 'src/app/core/helpers/spinner.helper';
import { UserService } from 'src/app/core/services/user.service';
import { SalaryComponent } from './salary.component';

@Pipe({ name: 'storageUrl' })
class StorageUrlPipeStub implements PipeTransform {
  transform(value: any) {
    return value;
  }
}

describe('SalaryComponent', () => {
  let component: SalaryComponent;
  let fixture: ComponentFixture<SalaryComponent>;
  let originalJQuery: any;
  let originalBackgroundColor: string;

  const modal = {
    close: () => undefined,
    getData: () => undefined,
    onClose: NEVER,
    onOpen: NEVER,
    open: () => undefined,
    setData: () => undefined
  };

  beforeEach(async(() => {
    originalBackgroundColor = document.body.style.backgroundColor;
    originalJQuery = (window as any).$;
    (window as any).$ = { fn: { dataTable: { ext: { search: [] } } } };
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      declarations: [SalaryComponent, StorageUrlPipeStub],
      imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterTestingModule,
        NoopAnimationsModule,
        BsDatepickerModule.forRoot(),
        BsDropdownModule.forRoot(),
        ButtonsModule.forRoot(),
        TimepickerModule.forRoot(),
        NgSelectModule
      ],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { params: NEVER, queryParams: NEVER, snapshot: { params: {}, queryParams: {} } }
        },
        {
          provide: ApplicationStateService,
          useValue: {
            IsHiddenLeftMenu: of(false),
            IsHiddenSearch: of(false),
            IsHiddenTopMenu: of(false)
          }
        },
        { provide: ElectronService, useValue: { isElectronApp: false } },
        {
          provide: NgxSmartModalService,
          useValue: { get: () => modal, getModal: () => modal }
        },
        {
          provide: PayrollService,
          useValue: {
            addSalary: () => NEVER,
            deleteEmployeePayrollSalary: () => NEVER,
            getPayrollCycle: () => NEVER,
            getPayrollCycleSiteSalary: () => NEVER,
            getSitePayrollCycleSalary: () => NEVER,
            getSiteSalary: () => NEVER,
            getSocialSecurityRate: () => NEVER,
            previewEmployeeWelfareFund: () => NEVER,
            suspendEmployeePayrollSalary: () => NEVER,
            updateCompletePayrollSiteSalary: () => NEVER,
            updatePaydayPayrollSiteSalary: () => NEVER,
            updatePayrollDeduction: () => NEVER,
            updateSalary: () => NEVER
          }
        },
        {
          provide: SpinnerHelper,
          useValue: { hideLoadingSpinner: () => undefined, showLoadingSpinner: () => undefined }
        },
        {
          provide: SiteService,
          useValue: {
            getSite: () => NEVER,
            getSiteFilter: () => NEVER,
            getSites: () => NEVER
          }
        },
        {
          provide: UserService,
          useValue: {
            getAvailableBanks: () => NEVER,
            getUserByIdCardNumber: () => NEVER,
            getUserFilter: () => NEVER
          }
        }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SalaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    document.body.style.backgroundColor = originalBackgroundColor;
    (window as any).$ = originalJQuery;
    localStorage.clear();
    sessionStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('payday', () => {
    const date = new Date(2026, 9, 31);
    const unpaid = {id: 1, isComplete: true, isPaid: false, manday: 1, totalAmount: 400} as Salary;
    const paid = {...unpaid, isPaid: true};
    const site = {payrollCycleId: 7, siteId: 4, status: 'complete'} as SitePayrollCycleSalary;
    const paidSite = {...site, status: 'paid'};
    let submit: jasmine.Spy;
    let status: jasmine.Spy;
    let rows: jasmine.Spy;
    let page: HTMLElement;

    beforeEach(() => {
      component.payrollCycleId = 7;
      component.siteId = 4;
      component.payrollCycle = {end: '2026-10-15'} as PayrollCycle;
      component.sitePayrollCycleSalary = site;
      component.salaries = [unpaid];
      component.paidForm.patchValue({payday: date});
      const payroll = TestBed.get(PayrollService);
      submit = spyOn(payroll, 'updatePaydayPayrollSiteSalary').and.returnValue(of([paid]));
      status = spyOn(payroll, 'getPayrollCycleSiteSalary').and.returnValue(of(paidSite));
      rows = spyOn(payroll, 'getSitePayrollCycleSalary').and.returnValue(of([paid, {...paid, id: 2}]));
      spyOn(payroll, 'getSocialSecurityRate').and.returnValue(of({}));
      spyOn(component, 'rerender');
      spyOn(modal, 'close');
      page = fixture.nativeElement;
      fixture.detectChanges();
    });

    it('shows the verified site and full salary list after a single submission', () => {
      const response = new Subject<Salary[]>();
      submit.and.returnValue(response);
      component.onPaid();
      component.onPaid();
      expect(submit).toHaveBeenCalledTimes(1);
      expect(submit).toHaveBeenCalledWith(7, 4, date);
      expect(status).not.toHaveBeenCalled();
      response.next([paid]);
      response.complete();
      fixture.detectChanges();
      expect(modal.close).toHaveBeenCalled();
      expect(status).toHaveBeenCalledWith(7, 4);
      expect(rows).toHaveBeenCalledWith(7, 4);
      expect(component.rerender).toHaveBeenCalledTimes(1);
      expect(page.querySelectorAll('tbody .fa-check-circle').length).toBe(2);
      expect(page.querySelector('tfoot').textContent).toContain('สั่งจ่ายแล้ว');
      expect(page.querySelector('.button__paid')).toBeNull();
      expect(page.querySelector('.button__export')).toBeTruthy();
    });

    it('rechecks stale status once after one second without resubmitting', fakeAsync(() => {
      status.and.returnValues(of(site), of(paidSite));
      component.onPaid();
      fixture.detectChanges();
      expect(page.textContent).toContain('กำลังตรวจสอบสถานะการสั่งจ่าย');
      expect(page.querySelector('.button__paid')).toBeNull();
      tick(999);
      expect(status).toHaveBeenCalledTimes(1);
      tick(1);
      expect(rows).toHaveBeenCalledTimes(2);
      expect(component.sitePayrollCycleSalary.status).toBe('paid');
      expect(submit).toHaveBeenCalledTimes(1);
    }));

    it('keeps rows and offers a read-only check after failed or inconsistent reads', fakeAsync(() => {
      rows.and.returnValues(throwError({status: 500}), of([unpaid]), of([paid]));
      component.onPaid();
      tick(1000);
      fixture.detectChanges();
      expect(component.salaries).toEqual([unpaid]);
      expect(page.querySelector('.button__paid')).toBeNull();
      expect(page.querySelector('.button__export')).toBeNull();
      const retry = page.querySelector<HTMLButtonElement>('tfoot button[type="button"]');
      expect(retry.textContent).toContain('ตรวจสอบสถานะอีกครั้ง');
      retry.click();
      fixture.detectChanges();
      expect(page.textContent).toContain('สั่งจ่ายแล้ว');
      expect(status).toHaveBeenCalledTimes(3);
      expect(submit).toHaveBeenCalledTimes(1);
    }));

    it('keeps a rejected payment editable and displays the server error', () => {
      submit.and.returnValues(throwError({error: 'กรุณาแก้ไขจำนวนแรง'}), of([paid]));
      component.onPaid();
      expect(component.payrollActionError).toBe('กรุณาแก้ไขจำนวนแรง');
      expect(modal.close).not.toHaveBeenCalled();
      expect(status).not.toHaveBeenCalled();
      component.onPaid();
      expect(component.sitePayrollCycleSalary.status).toBe('paid');
    });

    it('cancels a pending recheck when leaving the site', fakeAsync(() => {
      status.and.returnValue(of(site));
      component.onPaid();
      fixture.destroy();
      tick(1000);
      expect(status).toHaveBeenCalledTimes(1);
    }));
  });

  it('shows backend welfare-fund errors for a nonparticipating employee', () => {
    component.updateSalaryForm.patchValue({ is_employee_welfare_fund: false });
    component.ewfPreviewError = 'Employee Welfare Fund rate schedule is empty.';

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Employee Welfare Fund rate schedule is empty.');
  });
});
