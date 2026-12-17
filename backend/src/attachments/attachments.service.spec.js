const { AttachmentsService } = require('./attachments.service');

function file(originalname, mimetype, size = 100) {
  return { originalname, mimetype, size, buffer: Buffer.alloc(size) };
}

describe('AttachmentsService file checks', () => {
  const service = new AttachmentsService({}, {});

  it('accepts allowed files', () => {
    expect(service.checkFile(file('report.PDF', 'application/pdf'))).toEqual({
      extension: '.pdf',
      mimeType: 'application/pdf',
    });
  });

  it('blocks files that could run code in a browser', () => {
    expect(() => service.checkFile(file('page.html', 'text/html'))).toThrow(
      'not allowed',
    );
    expect(() => service.checkFile(file('logo.svg', 'image/svg+xml'))).toThrow(
      'not allowed',
    );
  });

  it('blocks a file whose type does not match its extension', () => {
    expect(() => service.checkFile(file('photo.png', 'application/pdf'))).toThrow(
      'does not match',
    );
  });

  it('blocks empty and missing files', () => {
    expect(() => service.checkFile(undefined)).toThrow('choose a file');
    expect(() => service.checkFile(file('a.pdf', 'application/pdf', 0))).toThrow(
      'empty',
    );
  });

  it('removes folders and odd characters from names', () => {
    expect(service.cleanFileName('../../etc/passwd')).toBe('passwd');
    expect(service.cleanFileName('my "plan"?.pdf')).toBe('my _plan__.pdf');
  });

  it('keeps Hindi file names readable', () => {
    const garbled = Buffer.from('रिपोर्ट.pdf', 'utf8').toString('latin1');
    expect(service.cleanFileName(garbled)).toBe('रिपोर्ट.pdf');
  });
});
