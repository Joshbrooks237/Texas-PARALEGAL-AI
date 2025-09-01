const fs = require('fs');
const path = require('path');

// This is a simple script to create placeholder PDF files
// In a real application, you would use actual legal form PDFs

const forms = [
  'divorce-petition.pdf',
  'child-custody-modification.pdf',
  'small-claims-petition.pdf',
  'eviction-notice.pdf',
  'power-of-attorney.pdf'
];

const formsDir = path.join(__dirname, '..', 'forms');

// Create forms directory if it doesn't exist
if (!fs.existsSync(formsDir)) {
  fs.mkdirSync(formsDir, { recursive: true });
}

// Create placeholder PDF files
forms.forEach(formName => {
  const formPath = path.join(formsDir, formName);
  
  if (!fs.existsSync(formPath)) {
    // Create a simple text file as placeholder
    const placeholderContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj

4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
72 720 Td
(Texas Legal Form: ${formName.replace('.pdf', '')}) Tj
ET
endstream
endobj

xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000204 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
297
%%EOF`;

    fs.writeFileSync(formPath, placeholderContent);
    console.log(`✅ Created placeholder: ${formName}`);
  } else {
    console.log(`⚠️  File already exists: ${formName}`);
  }
});

console.log('\n📋 Placeholder forms created successfully!');
console.log('💡 Replace these with actual legal form PDFs from official sources.'); 