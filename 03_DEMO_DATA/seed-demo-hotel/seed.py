from app.config import DEMO
from app.hotel_setup.seed import initialize

if __name__ == "__main__":
    if not DEMO:
        raise SystemExit("Chỉ tạo dữ liệu mẫu trong DEMO_MODE=1")
    initialize()
    print(
        "Đã khởi tạo demo 5A, gồm 3 tầng, 15 phòng, bảng giá, 10 dịch vụ và sổ mẫu. Có thể nhập thêm CSV 10 đơn."
    )
