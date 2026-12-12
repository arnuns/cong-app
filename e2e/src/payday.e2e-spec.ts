import { browser, by, element, ExpectedConditions as until } from 'protractor';

describe('Site payday', () => {
  it('refreshes the paid rows in place after a stale site status without repeating payday', async () => {
    await browser.get('/#/login');
    await browser.executeScript(() => {
      // Keep every request in this test local, including login and payday.
      const open = XMLHttpRequest.prototype.open;
      let statusReads = 0;
      (window as any).paydayWrites = 0;
      XMLHttpRequest.prototype.open = function(method: string, url: string) {
        open.call(this, method, '/mock');
        this.send = () => {
          const path = new URL(url, location.href).pathname.split('/api/')[1];
          if (path === 'payroll/7/site/4/payday' && method === 'PUT') {
            (window as any).paydayWrites++;
          }
          const paid = (window as any).paydayWrites > 0;
          if (paid && path === 'payroll/7/sitesalary/4') {
            statusReads++;
          }
          const row = {id: 1, firstName: 'Test', manday: 1, totalAmount: 400, isComplete: true, isPaid: paid};
          const responses = {
            'authen': {roleId: 'hr', firstName: 'Test', lastName: 'HR'},
            'site/4': {id: 4, code: 'TEST', fullName: 'Test site'},
            'payroll/7': {id: 7, start: '2026-10-01', end: '2026-10-15'},
            'Payroll/SocialSecurity/Rate': {rate: 0.05},
            'payroll/7/site/4/payday': [row],
            'payroll/7/site/4/salary/all': [row],
            'payroll/7/sitesalary/4': {
              payrollCycleId: 7, siteId: 4,
              status: statusReads > 1 ? 'paid' : 'complete'
            }
          };
          Object.defineProperties(this, {
            status: {value: 200},
            response: {value: JSON.stringify(responses[path] || 0)}
          });
          this.dispatchEvent(new Event('load'));
        };
      };
    });
    await element(by.css('[formControlName="username"]')).sendKeys('0000001');
    await element(by.css('[formControlName="password"]')).sendKeys('test');
    await element(by.css('app-login button[type="submit"]')).click();
    await browser.wait(until.urlContains('#/home'), 5000);
    const route = '#/payroll/7/site/4/salary';
    await browser.executeScript('location.hash = arguments[0]', route);
    await element(by.css('.button__paid')).click();
    await element(by.id('payday')).click();
    await element.all(by.css('bs-datepicker-container [role="gridcell"] span:not(.is-other-month)')).first().click();
    const confirm = element(by.css('.paid-dialog .btn-primary'));
    await browser.wait(until.elementToBeClickable(confirm), 5000);
    await confirm.click();
    const status = element(by.css('.salary-table tfoot [role="status"]'));
    await browser.wait(until.textToBePresentInElement(status, 'สั่งจ่ายแล้ว'), 5000);
    expect(await browser.getCurrentUrl()).toContain(route);
    expect(await element(by.css('.salary-table tbody .fa-check-circle')).isDisplayed()).toBe(true);
    expect(await element(by.css('.button__paid')).isPresent()).toBe(false);
    expect(await element(by.css('app-salary .button__export')).isDisplayed()).toBe(true);
    expect(await browser.executeScript('return window.paydayWrites')).toBe(1);
  }, 180000);
});
