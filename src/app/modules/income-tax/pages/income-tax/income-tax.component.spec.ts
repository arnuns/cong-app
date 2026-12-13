import { fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { of, Subject, throwError } from 'rxjs';
import { MomentHelper } from 'src/app/core/helpers/moment.helper';
import { IncomeTaxComponent } from './income-tax.component';

describe('IncomeTaxComponent', () => {
  let component: IncomeTaxComponent;
  let spinner: jasmine.SpyObj<any>;
  let payroll: jasmine.SpyObj<any>;

  beforeEach(() => {
    spinner = jasmine.createSpyObj('SpinnerHelper', ['showLoadingSpinner', 'hideLoadingSpinner']);
    payroll = jasmine.createSpyObj('PayrollService', ['getUserIncomeTaxFilter']);
    component = new IncomeTaxComponent(
      {} as any, new FormBuilder(), new MomentHelper(), {} as any, {} as any, payroll, spinner,
      { getSites: () => of([{ id: 1 }]) } as any, {} as any
    );
  });

  it('loads cached sites without a second table draw or a page overlay', () => {
    const refresh = spyOn(component, 'refreshTable');
    component.ngOnInit();
    expect(component.sites.length).toBe(1);
    expect(refresh).not.toHaveBeenCalled();
    expect(component.dtOptions.processing).toBe(true);
    expect(spinner.showLoadingSpinner).not.toHaveBeenCalled();
    expect(spinner.hideLoadingSpinner).not.toHaveBeenCalled();
  });

  it('finishes successful and failed draws without hiding an export spinner', fakeAsync(() => {
    const rows = new Subject<any>();
    payroll.getUserIncomeTaxFilter.and.returnValues(rows, throwError(new Error('failed')));
    const table = { order: () => [[1, 'asc']], page: { info: () => ({ page: 0, length: 50 }) } };
    (component as any).datatableElement = { dtInstance: Promise.resolve(table) };
    const done = jasmine.createSpy('done');
    component.initialData();
    component.initDateControl();
    const draw = component.dtOptions.ajax as DataTables.FunctionAjax;
    draw({}, done, null);
    flushMicrotasks();
    expect(done).not.toHaveBeenCalled();
    rows.next({ data: [{}], total: 1 });
    expect(done).toHaveBeenCalledWith({ recordsTotal: 1, recordsFiltered: 1, data: [] });
    draw({}, done, null);
    flushMicrotasks();
    expect(done).toHaveBeenCalledTimes(2);
    expect(done).toHaveBeenCalledWith({ recordsTotal: 0, recordsFiltered: 0, data: [] });
    expect(component.userIncomeTaxes).toEqual([]);
    expect(spinner.hideLoadingSpinner).not.toHaveBeenCalled();
  }));
});
