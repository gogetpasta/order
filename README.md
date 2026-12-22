# GO GET PASTA! • GitHub + Cloudflare Pages

เว็บสั่งล่วงหน้าและรับที่ร้าน ใช้ GitHub เก็บซอร์ส และ Cloudflare Pages รันหน้าเว็บพร้อม Worker และ D1 ไม่ต้องเปิด GitHub Pages

## 1. อัปโหลด GitHub
- สร้าง Repository ใหม่ชื่อ go-get-pasta เลือก Private แนะนำให้ใช้ branch main
- แตก ZIP แล้วลากไฟล์และโฟลเดอร์ภายในทั้งหมดเข้า Upload files จากนั้นกด Commit changes
- ที่หน้าแรกของ repo ต้องเห็น build.mjs, api.mjs, schema.sql, package.json, test.mjs และโฟลเดอร์ web กับ drizzle โดยตรง
- ห้ามใส่รหัสผ่านหรือข้อมูลลูกค้าลงใน repo

## 2. สร้างฐานข้อมูลใหม่
ใน Cloudflare เลือก D1 สร้างฐานชื่อ go-get-pasta-db เปิด Console แล้วเรียกคำสั่งจาก schema.sql ทีละ CREATE TABLE จนครบ ใช้กับฐานว่างครั้งเดียว ไม่ต้องรันไฟล์ใน drizzle ซ้ำ
ฐานใหม่ไม่มีข้อมูลลูกค้า เมนูที่ผูกไว้ รหัสผ่าน หรือออเดอร์จากเว็บเดิม

## 3. เชื่อม Git
สร้างโครงการ Cloudflare Pages แบบ Connect to Git เลือก GitHub อนุญาตเฉพาะ repo ร้าน แล้วตั้งค่าตามนี้

| ช่อง | ค่า |
|---|---|
| Production branch | main |
| Framework preset | None |
| Root directory | เว้นว่าง (ราก repo) |
| Build command | node build.mjs |
| Build output directory | dist |

ตั้งค่า Production ใน Settings ของ Pages แล้วสั่ง Deploy ใหม่หลังเปลี่ยนค่า
- Bindings → D1 database ตั้งชื่อตัวแปร DB เลือก go-get-pasta-db
- Variables and Secrets → เพิ่ม Secret ชื่อ OWNER_SETUP_KEY ใช้รหัสสุ่มส่วนตัวอย่างน้อย 24 ตัวอักษร ไม่ใช้รหัสผ่านร้าน ไม่เก็บค่านี้ใน GitHub หรือส่งในแชท
- อย่าผูก Preview กับฐานจริง ถ้าจะทดสอบให้ใช้คนละฐาน

## 4. ตั้งค่าร้าน
1. เปิด URL ที่ Cloudflare ให้ กดฟันเฟือง ใส่ OWNER_SETUP_KEY และตั้งรหัสร้านใหม่ แล้วลบ Secret นี้และ Deploy อีกครั้งโดยใช้ฐานเดิม เข้าระบบเจ้าของครั้งถัดไปเว้นชื่อพนักงานว่าง
2. ผูกลิงก์ Google Sheets แบบ CSV เฉพาะแท็บเมนูสาธารณะ รองรับ 17 คอลัมน์ เรียงเมนูตาม RollNumber จากน้อยไปมาก โดยไม่ใช้ SortOrder; ค่าว่างหรือไม่ใช่ตัวเลขอยู่ท้ายรายการ และเลขซ้ำคงลำดับเดิมในชีต ตรวจเมนู ราคา และเวลานัดรับก่อนใช้ อย่าเผยแพร่แท็บข้อมูลส่วนตัว
3. ถ้าใช้ LINE Login ให้ตั้ง LIFF endpoint เป็น https://โดเมนใหม่/ เลือก openid และ profile กรอก LIFF ID และ LINE Login Channel ID ในโหมดร้านค้า ทดสอบก่อนเปลี่ยน Rich Menu ของ LINE OA
4. ตรวจสอบเบอร์พร้อมเพย์ 0896905945 และ LINE https://lin.ee/tMdtSod ใน web/receipt.js ระบบแสดง QR รับเงินจริงแม้ใช้เมนูตัวอย่าง พนักงานตรวจสลิปและเงินเข้าด้วยตนเอง
5. ทดสอบ Guest, สมาชิก, คิวครัว และการบันทึกภาพบนมือถือก่อนเปิดขาย ไม่มีการย้ายข้อมูลอัตโนมัติ การส่งประวัติล็อกอินไป Sheets ส่วนตัวยังต้องตั้ง Apps Script และ secrets ต่างหาก

## ดูแลระบบ
แก้ไฟล์ต้นทางใน GitHub และ commit ไปยัง main เพื่อให้ Pages build ใหม่ ไม่ต้อง commit dist
ทดสอบในเครื่องด้วย Node.js 22.13 ขึ้นไป รัน npm test ใช้ฐาน SQLite ในหน่วยความจำ ไม่มีการสั่งอาหารหรือชำระเงินจริง
