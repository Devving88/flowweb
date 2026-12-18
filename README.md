# FlowWeb — รวมจุดเด่นของ Flowchart, Figma, Photoshop, Miro, Canva และ Webflow ไว้ในที่เดียว

เว็บแอปพลิเคชันสำหรับออกแบบเว็บไซต์แบบ 3 โหมดที่เชื่อมข้อมูลกันครบวงจร พร้อม Export โค้ดใช้งานได้จริงทันที:

## ฟีเจอร์เด่นจากแต่ละแอป
- **จาก draw.io / Whimsical / Miro (โหมด ผัง Flow):**
  - สร้างหน้าเว็บและลากเส้นเชื่อมปุ่ม/ลิงก์/ฟอร์มข้ามหน้า
  - คลิกปุ่ม `×` กลางเส้นเพื่อเปลี่ยนหน้าปลายทางหรือลบเส้นในคลิกเดียว + ลากปลายเส้นย้ายไปหน้าอื่น (`onReconnect`)
  - **Sticky Notes** แปะโน้ตไอเดียหลากสี (เหลือง/ชมพู/ฟ้า/เขียว/ม่วง) บนกระดาน Flow
  - **Auto Layout** จัดเรียงหน้าเว็บอัตโนมัติ
- **จาก Figma / Linear:**
  - **Command Palette (`Ctrl+K`)** ค้นหาหน้า สลับโหมด สร้างหน้า เปลี่ยน Theme และ Export ได้ทันที (รองรับคีย์บอร์ดไทย)
  - **Smart Center Guides** เส้นช่วยจัดกึ่งกลางอัตโนมัติขณะลาก Layer
  - **ปุ่ม Align 6 ทิศทาง** และ **Context Menu (คลิกขวา)** ครบทุกโหมด
- **จาก Photoshop (โหมด สตูดิโออิสระ):**
  - Toolbar ภาษาไทยขนาดใหญ่อ่านง่าย พร้อมคีย์ลัด (`V/T/R/O/L/B/I/S/P`)
  - กด **`Enter`** เพื่อเปิด **Quick Transform HUD** ปรับกว้าง/สูง/Scale%/หมุน/ความทึบ และล็อกสัดส่วนได้กับทุก Layer
  - **Layers Panel** (ลากเรียง Z-index, ซ่อน/แสดง, ล็อก), **Blend Modes**, **Copy/Paste Style**, **Drop Shadow**, **Gradient**, **พู่กันวาดอิสระ (SVG)**, และ **Filters** (Blur, Brightness, Contrast, Saturation, Hue, Grayscale, Sepia)
- **จาก Canva:**
  - **Theme Color Swatches** คลิกเลือกสีให้เข้ากับทั้งเว็บได้ทันที
  - **คลังสื่อ & ของตกแต่ง** นำเข้า **GIF / PNG / JPG / WebP / AVIF / MP4 / WebM** (อัปโหลด, วาง URL, หรือ Drag & Drop บนกระดาน), Emoji Stickers, ป้ายเคลื่อนไหว, **Mask รูปทรง (`clip-path`)** และ **Animation (`@keyframes`)**
- **จาก Webflow / Dev Tools (โหมด แต่งหน้าเว็บ & Export):**
  - Section Builder แบบ Responsive (Navbar, Hero, Features, Content, Pricing, CTA, Form, Footer)
  - **Interactive Preview** คลิกข้ามหน้าและส่งฟอร์มได้จริงในจอ Desktop / Tablet / Mobile
  - **Dual Export:** เลือกได้ทั้ง **`HTML + CSS (styles.css)`** และ **`HTML + Tailwind CDN`** ดาวน์โหลดเป็นไฟล์ `.zip` เปิดใช้งานได้ทันที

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
