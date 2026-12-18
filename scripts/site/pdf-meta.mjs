// Writes the document properties of a PDF (title, author, subject, keywords, language) with @cantoo/pdf-lib, which comes with the print tool.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(process.env.OQF_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '../../..'));
const { PDFDocument, PDFName, PDFString, PDFBool } = createRequire(join(ROOT, 'tools/print/package.json'))('@cantoo/pdf-lib');

export async function setPdfMeta(file, { title, author, subject, keywords, language, creator }) {
  const pdf = await PDFDocument.load(readFileSync(file), { updateMetadata: false });
  pdf.setTitle(title); pdf.setAuthor(author); pdf.setSubject(subject); pdf.setKeywords(keywords.split(',').map((k) => k.trim()));
  pdf.setCreator(creator); pdf.setProducer(creator);
  const now = new Date(); pdf.setCreationDate(now); pdf.setModificationDate(now);
  pdf.catalog.set(PDFName.of('Lang'), PDFString.of(language));                        // language of the document (accessibility)
  const prefs = pdf.context.obj({ DisplayDocTitle: PDFBool.True });                    // the window shows the title, not the file name
  pdf.catalog.set(PDFName.of('ViewerPreferences'), prefs);
  writeFileSync(file, await pdf.save());
}
