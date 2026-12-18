# FlowWeb — ออกแบบเว็บไซต์แบบ Flowchart + Design Studio ได้โค้ด HTML/CSS ทันที

เว็บแอปพลิเคชันสำหรับออกแบบเว็บไซต์แบบ 3 โหมดที่เชื่อมข้อมูลกันครบวงจร:
- **ผัง Flow (Flow View):** สร้างหน้าเว็บและลากเส้นเชื่อมปุ่ม/ลิงก์/ฟอร์มระหว่างหน้าเหมือนเขียน Flowchart
- **แต่งหน้าเว็บ (Page Builder View):** เลือกลาก/สลับลำดับ Section สำเร็จรูป (Navbar, Hero, Features, Split Content, Pricing, CTA, Form, Footer) พร้อมปรับสี/ฟอนต์ทั้งเว็บผ่าน Theme
- **สตูดิโออิสระ (Design Studio View):** เครื่องมือสไตล์ Photoshop/Figma — Toolbar พร้อมคีย์ลัด (`V/T/R/O/L/B/I/S/P`), Layers, Blend Modes, Drop Shadow, Gradient, พู่กันวาดอิสระ (SVG), ฟิลเตอร์ภาพ (`Blur`, `Brightness`, `Contrast`, `Saturation`, `Hue`, `Grayscale`, `Sepia`), คลังสติกเกอร์ & ป้ายเคลื่อนไหว, นำเข้า **GIF / PNG / JPG / WebP / AVIF / MP4 / WebM** (อัปโหลด, วาง URL หรือ Drag & Drop บนกระดาน), Mask รูปทรง (`clip-path`) และ Animation (`@keyframes`)
- **Interactive Preview:** ทดลองคลิกปุ่ม ลิงก์ และส่งฟอร์มข้ามหน้าได้จริงในโหมด Desktop / Tablet / Mobile
- **Export HTML5 + CSS3:** ดูโค้ด คัดลอก ดาวน์โหลดรายไฟล์ หรือดาวน์โหลดทั้งเว็บเป็นไฟล์ `.zip` พร้อมเปิดใช้งานทันที

## วิธีรันโปรเจกต์

```powershell
npm install
npm run dev
```

## คำสั่งอื่น ๆ

```powershell
npm test       # รัน Unit tests (Vitest)
npm run build  # TypeScript check + Production build
npm run preview
```
