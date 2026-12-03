import { Test, TestingModule } from '@nestjs/testing';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

describe('ReportsController', () => {
  let controller: ReportsController;
  let serviceMock: jest.Mocked<Partial<ReportsService>>;

  beforeEach(async () => {
    serviceMock = {
      exportAuditorDocx: jest.fn().mockResolvedValue({
        buffer: Buffer.from('PK_DOCX_MOCK'),
        filename: 'Atlas_CA_GST_2026-11.docx',
      }),
      exportAuditorPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF_MOCK')),
      exportAuditorCsv: jest.fn().mockResolvedValue('\uFEFFcol1,col2'),
      exportSalesDocx: jest.fn().mockResolvedValue({
        buffer: Buffer.from('PK_SALES_MOCK'),
        filename: 'Atlas_Sales_Report_2026-04-01_to_2026-12-03.docx',
      }),
      getAuditorExportFilename: jest.fn().mockImplementation((_p, ext) => `Atlas_CA_GST_2026-11.${ext}`),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [{ provide: ReportsService, useValue: serviceMock }],
    }).compile();

    controller = module.get<ReportsController>(ReportsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('streams CA Auditor Word (.docx) with proper MIME type and filename', async () => {
    const res: any = {
      setHeader: jest.fn(),
      end: jest.fn(),
    };
    await controller.exportAuditorDocx(res, 'monthly', undefined, undefined, undefined, '2026-11', undefined, undefined, 'GST');
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename=Atlas_CA_GST_2026-11.docx',
    );
    expect(res.end).toHaveBeenCalledWith(Buffer.from('PK_DOCX_MOCK'));
  });

  it('streams Sales Report Word (.docx) with proper headers', async () => {
    const res: any = {
      setHeader: jest.fn(),
      end: jest.fn(),
    };
    await controller.exportSalesDocx(res, 'ALL', undefined, undefined);
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename=Atlas_Sales_Report_2026-04-01_to_2026-12-03.docx',
    );
    expect(res.end).toHaveBeenCalled();
  });
});
