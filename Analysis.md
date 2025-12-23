
# วิเคราะห์ระบบ Request Out-of-Factory

## 1. User Flow Analysis
(เนื้อหาเดิม...)

## 2. System Architecture
(เนื้อหาเดิม...)

## 3. Database Schema (Optimized for PostgreSQL)
โครงสร้างฐานข้อมูลแบบ Relational สำหรับรองรับการเติบโต:
*   **Table: Users:** เก็บข้อมูลพนักงานและบทบาท (RBAC) พร้อมรหัสผ่าน Hash
*   **Table: GatePasses:** จัดการ Lifecycle ของคำขอตั้งแต่เริ่มสร้างจนถึงกลับเข้าโรงงาน
*   **Table: Approvals:** บันทึกเส้นทางการอนุมัติ (Audit Trail) เพื่อความโปร่งใส
*   **Table: Sessions:** ตรวจสอบอุปกรณ์ที่เข้าถึงระบบเพื่อป้องกันการปลอมแปลงสิทธิ์
*   **Table: AuditLogs:** บันทึกทุกการเปลี่ยนแปลงข้อมูล (Change Data Capture - CDC)

### Key Features of Schema:
- **Soft Delete Support:** มีฟิลด์ `deleted_at` เพื่อความปลอดภัยในการลบข้อมูล
- **Device Fingerprinting:** เก็บข้อมูล OS, Browser และ Screen Size เพื่อทำ Adaptive UX
- **Performance:** มีการทำ Index ในจุดที่สำคัญสำหรับการออกรายงานรายเดือน

## 4. Button Logics
(เนื้อหาเดิม...)
