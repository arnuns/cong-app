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
import { NEVER, of } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { ApplicationStateService } from 'src/app/core/services/application-state.service';
import { CacheService } from 'src/app/core/services/cache/cache.service';
import { ElectronService } from 'ngx-electron';
import { PayrollService } from 'src/app/core/services/payroll.service';
import { SpinnerHelper } from 'src/app/core/helpers/spinner.helper';
import { PayslipComponent } from './payslip.component';

@Pipe({ name: 'storageUrl' })
class StorageUrlPipeStub implements PipeTransform {
  transform(value: any) {
    return value;
  }
}

describe('PayslipComponent', () => {
  let component: PayslipComponent;
  let fixture: ComponentFixture<PayslipComponent>;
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
      declarations: [PayslipComponent, StorageUrlPipeStub],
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
          provide: PayrollService,
          useValue: {
            getPayrollCycle: () => NEVER,
            getSitePayrollCycleSalaryPayslip: () => NEVER
          }
        },
        {
          provide: CacheService,
          useValue: {
            get: () => NEVER
          }
        },
        {
          provide: SpinnerHelper,
          useValue: { hideLoadingSpinner: () => undefined, showLoadingSpinner: () => undefined }
        }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PayslipComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    document.body.style.backgroundColor = originalBackgroundColor;
    (window as any).$ = originalJQuery;
    localStorage.clear();
    sessionStorage.clear();
  });

  it('renders the accumulated income of each slip independently of monthly tax income', () => {
    const salary = {
      empNo: 7, user: { role: { nameTH: 'Guard' } }, totalIncome: 9770, totalDeductible: 2260, totalAmount: 7510
    };
    component.userSalarys = [
      { ...salary, accumulatedIncome: 211210 },
      { ...salary, accumulatedIncome: 0 }
    ] as any;
    component.userIncomeTaxes = [{ empNo: 7, income: 144860, tax: 123.45 }] as any;
    fixture.detectChanges();

    const rows = Array.from(fixture.nativeElement.querySelectorAll('tr') as NodeListOf<HTMLTableRowElement>)
      .filter(row => row.textContent.includes('เงินได้สะสม'));
    expect(rows[0].cells[0].textContent).toContain('211,210.00');
    expect(rows[0].cells[1].textContent).toContain('123.45');
    expect(rows[1].cells[0].textContent).toContain('-');
    expect(fixture.nativeElement.textContent).toContain('7,510.00');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
