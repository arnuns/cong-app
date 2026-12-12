import { jsPDF } from 'jspdf';
import { ApplicationStateService } from 'src/app/core/services/application-state.service';
import { EmployeeCertificateComponent } from './employee-certificate.component';

describe('EmployeeCertificateComponent', () => {
  it('exports the certificate and portrait on one landscape A4 page', async () => {
    const background = document.body.style.backgroundColor;
    const certificate = document.createElement('div');
    certificate.id = 'certificate-employee';
    certificate.textContent = 'หนังสือรับรอง';
    document.body.appendChild(certificate);

    const saved = new Promise<jsPDF>(resolve => {
      jsPDF.API.events.push(['initialized', function(this: jsPDF) {
        this.save = jasmine.createSpy('save').and.callFake((filename: string) => {
          expect(filename).toMatch(/^cong_42_certificate_\d+\.pdf$/);
          resolve(this);
          return this;
        });
      }]);
    });
    try {
      const component = new EmployeeCertificateComponent(null, new ApplicationStateService(), null, null, null);
      component.empNo = 42;
      component.imageProfile = document.createElement('canvas').toDataURL();
      component.convertToPdf();

      const pdf = await saved;
      expect(pdf.getNumberOfPages()).toBe(1);
      expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(841.89);
      expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(595.28);
      expect(pdf.output().match(/\/Subtype \/Image/g).length).toBeGreaterThanOrEqual(2);
    } finally {
      jsPDF.API.events.pop();
      certificate.remove();
      document.body.style.backgroundColor = background;
    }
  });
});
