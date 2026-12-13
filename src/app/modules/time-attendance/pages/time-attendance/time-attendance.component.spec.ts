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
import { ApplicationStateService } from 'src/app/core/services/application-state.service';
import { ElectronService } from 'ngx-electron';
import { MomentHelper } from 'src/app/core/helpers/moment.helper';
import { NgxSmartModalService } from 'ngx-smart-modal';
import { Papa } from 'ngx-papaparse';
import * as FileSaver from 'file-saver';
import { SpinnerHelper } from 'src/app/core/helpers/spinner.helper';
import { TimeAttendanceService } from 'src/app/core/services/time-attendance.service';
import { UserService } from 'src/app/core/services/user.service';
import { TimeAttendanceComponent } from './time-attendance.component';

@Pipe({ name: 'storageUrl' })
class StorageUrlPipeStub implements PipeTransform {
  transform(value: any) {
    return value;
  }
}

describe('TimeAttendanceComponent', () => {
  let component: TimeAttendanceComponent;
  let fixture: ComponentFixture<TimeAttendanceComponent>;
  let originalJQuery: any;
  let originalBackgroundColor: string;

  let spinner: jasmine.SpyObj<SpinnerHelper>;
  let sites: Subject<any[]>;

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
    sites = new Subject<any[]>();
    originalBackgroundColor = document.body.style.backgroundColor;
    originalJQuery = (window as any).$;
    (window as any).$ = { fn: { dataTable: { ext: { search: [] } } } };
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      declarations: [TimeAttendanceComponent, StorageUrlPipeStub],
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
        { provide: ElectronService, useValue: { isElectronApp: false } },
        { provide: MomentHelper, useClass: MomentHelper },
        {
          provide: NgxSmartModalService,
          useValue: { get: () => modal, getModal: () => modal }
        },
        Papa,
        {
          provide: SpinnerHelper,
          useValue: spinner
        },
        {
          provide: TimeAttendanceService,
          useValue: {
            createTimeAttendance: () => NEVER,
            deleteTimeAttendance: () => NEVER,
            getSiteTimeAttendanceByDateRange: () => NEVER,
            getTimeAttendanceSites: () => sites,
            updateTimeAttendance: () => NEVER
          }
        },
        {
          provide: UserService,
          useValue: {
            getUserFilter: () => NEVER
          }
        }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TimeAttendanceComponent);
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

  it('keeps site actions disabled until the selected site is available', () => {
    component.timeAttendanceForm.patchValue({ site_id: 7 });
    fixture.detectChanges();
    const add = fixture.nativeElement.querySelector('.button__add');
    expect(add.disabled).toBe(true);
    sites.next([]);
    expect(component.siteCheckpoints).toEqual([]);
    sites.next([{ id: 7, siteCheckpoints: [] }]);
    fixture.detectChanges();
    expect(add.disabled).toBe(false);
  });

  it('waits for the row site before selecting its work period for editing', () => {
    const open = spyOn(modal, 'open');
    const row = { siteId: 7, startTime: '08:00', endTime: '17:00', workDate: '2026-12-13' } as any;
    component.onClickEdit(row);
    expect(open).not.toHaveBeenCalled();

    sites.next([{ id: 7, siteCheckpoints: [], siteWorkRates: [{ startTime: '08:00', endTime: '17:00' }] }]);
    component.onClickEdit(row);
    expect(component.editForm.get('period_time').value).toBe(0);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('exports checkpoint names after the leave time and leaves missing names blank', () => {
    const site = { id: 7, name: 'หน่วยงานทดสอบ', siteCheckpoints: [] };
    const row = {
      site,
      empNo: 1001,
      employeeName: 'พนักงานทดสอบ',
      user: { userPosition: { nameTH: 'เจ้าหน้าที่' } },
      workDate: '2026-12-13',
      startTime: '08:00:00',
      endTime: '17:00:00',
      checkInTime: '2026-12-13T08:00:00',
      leaveTime: '2026-12-13T17:00:00'
    };
    const checkpointName = 'จุดตรวจ, ประตู 1';
    const papa: Papa = TestBed.get(Papa);
    const unparse = spyOn(papa, 'unparse').and.callThrough();
    const saveAs = spyOn(FileSaver, 'saveAs');
    spyOn(TestBed.get(TimeAttendanceService), 'getSiteTimeAttendanceByDateRange').and.returnValue(of([
      { ...row, timeAttendanceSiteCheckpoint: { siteCheckpointId: 1, checkpointName } },
      { ...row, timeAttendanceSiteCheckpoint: null },
      { ...row, timeAttendanceSiteCheckpoint: { siteCheckpointId: 2 } }
    ]));
    sites.next([site]);
    component.timeAttendanceForm.patchValue({ site_id: site.id });

    component.onExport();

    expect(saveAs).toHaveBeenCalledTimes(1);
    const [header, ...rows] = papa.parse(unparse.calls.mostRecent().returnValue).data;
    expect(header.slice(-3)).toEqual(['เวลาออก', 'ชื่อจุด', 'สาย (นาที)']);
    expect(rows.map(cells => cells[header.indexOf('ชื่อจุด')])).toEqual([checkpointName, '', '']);
  });

  it('shows delete progress on the button and allows retry after failure', () => {
    const pending = new Subject<void>();
    const request = spyOn(TestBed.get(TimeAttendanceService), 'deleteTimeAttendance').and.returnValues(pending, of(null));
    const close = spyOn(modal, 'close');
    const refresh = spyOn(component, 'refreshTable');
    component.deleteForm.patchValue({ id: 7 });
    const button = fixture.nativeElement.querySelector('.btn-danger');

    button.click();
    component.onDelete();
    fixture.detectChanges();
    expect(request).toHaveBeenCalledTimes(1);
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('กำลังลบ');
    expect(spinner.showLoadingSpinner).not.toHaveBeenCalled();

    pending.error(new Error('failed'));
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(close).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();

    component.onDelete();
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(spinner.hideLoadingSpinner).not.toHaveBeenCalled();
  });
});
