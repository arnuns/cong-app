import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { BsDatepickerModule } from 'ngx-bootstrap/datepicker';
import { BsDropdownModule } from 'ngx-bootstrap/dropdown';
import { ButtonsModule } from 'ngx-bootstrap/buttons';
import { TimepickerModule } from 'ngx-bootstrap/timepicker';
import { NgSelectModule } from '@ng-select/ng-select';
import { NEVER, of, Subject } from 'rxjs';
import { Hospital } from 'src/app/core/models/hospital';
import { ApplicationStateService } from 'src/app/core/services/application-state.service';
import { MomentHelper } from 'src/app/core/helpers/moment.helper';
import { NgxSmartModalService } from 'ngx-smart-modal';
import { Papa } from 'ngx-papaparse';
import { PayrollService } from 'src/app/core/services/payroll.service';
import { SiteService } from 'src/app/core/services/site.service';
import { SpinnerHelper } from 'src/app/core/helpers/spinner.helper';
import { UserService } from 'src/app/core/services/user.service';
import { SocialSecurityComponent } from './social-security.component';

@Pipe({ name: 'storageUrl' })
class StorageUrlPipeStub implements PipeTransform {
  transform(value: any) {
    return value;
  }
}

describe('SocialSecurityComponent', () => {
  let component: SocialSecurityComponent;
  let fixture: ComponentFixture<SocialSecurityComponent>;
  let originalJQuery: any;
  let originalBackgroundColor: string;

  let spinner: jasmine.SpyObj<SpinnerHelper>;
  let months: Subject<any[]>;

  const modal = {
    close: () => undefined,
    getData: () => undefined,
    onClose: NEVER,
    onOpen: NEVER,
    open: () => undefined,
    setData: () => undefined
  };

  beforeEach(async(() => {
    spinner = jasmine.createSpyObj('SpinnerHelper', ['showLoadingSpinner', 'hideLoadingSpinner']);
    months = new Subject<any[]>();
    originalBackgroundColor = document.body.style.backgroundColor;
    originalJQuery = (window as any).$;
    (window as any).$ = { fn: { dataTable: { ext: { search: [] } } } };
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      declarations: [SocialSecurityComponent, StorageUrlPipeStub],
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
          provide: ApplicationStateService,
          useValue: {
            IsHiddenLeftMenu: of(false),
            IsHiddenSearch: of(false),
            IsHiddenTopMenu: of(false)
          }
        },
        { provide: MomentHelper, useClass: MomentHelper },
        {
          provide: NgxSmartModalService,
          useValue: { get: () => modal, getModal: () => modal }
        },
        {
          provide: Papa,
          useValue: {
            unparse: () => NEVER
          }
        },
        {
          provide: PayrollService,
          useValue: {
            getSocialSecurityHistories: () => NEVER,
            getSocialSecurityHistoryMonthName: () => months,
            updateSocialSecurityHistory: () => NEVER
          }
        },
        {
          provide: SpinnerHelper,
          useValue: spinner
        },
        {
          provide: SiteService,
          useValue: {
            getSites: () => of([])
          }
        },
        {
          provide: UserService,
          useValue: {
            getHospitals: () => of([])
          }
        }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SocialSecurityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    document.body.style.backgroundColor = originalBackgroundColor;
    (window as any).$ = originalJQuery;
    localStorage.clear();
    sessionStorage.clear();
  });

  it('uses only DataTables processing while loading the list', () => {
    expect(component.dtOptions.processing).toBe(true);
    expect(spinner.showLoadingSpinner).not.toHaveBeenCalled();
  });

  it('enables export and refreshes only when a month is available', () => {
    const refresh = spyOn(component, 'refreshTable');
    const button = fixture.nativeElement.querySelector('.button__export');
    component.socialSecurityForm.patchValue({ payroll_year_month: '2025,10' });
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    months.next([]);
    expect(refresh).not.toHaveBeenCalled();
    months.next([{ payrollYear: 2026, payrollMonth: 12, monthName: 'December' }]);
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(component.selectedMonth).toBe('2026,12');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(spinner.hideLoadingSpinner).not.toHaveBeenCalled();
  });

  it('shows save progress on the button and allows retry after failure', () => {
    const pending = new Subject<void>();
    const request = spyOn(TestBed.get(PayrollService), 'updateSocialSecurityHistory').and.returnValues(pending, of(null));
    const close = spyOn(modal, 'close');
    const refresh = spyOn(component, 'refreshTable');
    component.socialSecurityForm.patchValue({ payroll_year_month: '2026,12' });
    months.next([{ payrollYear: 2026, payrollMonth: 12, monthName: 'December' }]);
    component.hospitals = [{ id: 1, name: 'Hospital' } as Hospital];
    component.editForm.patchValue({ idcard_no: 'test', social_hospital_id: 1 });
    const button = fixture.nativeElement.querySelector('ngx-smart-modal .btn-primary');

    fixture.detectChanges();
    button.click();
    component.onEdit();
    fixture.detectChanges();
    expect(request).toHaveBeenCalledTimes(1);
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('กำลังบันทึก');
    expect(spinner.showLoadingSpinner).not.toHaveBeenCalled();

    pending.error(new Error('failed'));
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(close).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();

    component.onEdit();
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(spinner.hideLoadingSpinner).not.toHaveBeenCalled();
  });
});
