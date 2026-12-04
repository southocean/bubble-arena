/* Mật Mã: the word pool. Short, concrete Vietnamese words, many with more than one meaning (so one clue can link several). */
(function (root) {
  const WORDS = ('Bàn,Ghế,Lá,Đầu,Cờ,Ngân hàng,Cầu,Đường,Mặt trăng,Mặt trời,Sao,Biển,Sông,Núi,Rừng,Mây,Mưa,Gió,Bão,Tuyết,' +
    'Lửa,Nước,Đá,Cát,Đất,Vàng,Bạc,Sắt,Gỗ,Giấy,Kính,Gương,Cửa,Nhà,Mái,Tường,Cột,Sân,Vườn,Ao,' +
    'Hồ,Giếng,Thuyền,Tàu,Xe,Máy bay,Tên lửa,Bánh xe,Lốp,Phanh,Còi,Đèn,Nến,Pin,Điện,Sóng,Đài,Tivi,Phim,Ảnh,' +
    'Tranh,Bút,Mực,Sách,Báo,Thư,Tem,Phong bì,Hộp,Túi,Ví,Tiền,Xu,Thẻ,Vé,Chìa khóa,Khóa,Két,Kho,Chợ,' +
    'Trường,Lớp,Thầy,Bảng,Phấn,Thước,Sổ,Điểm,Thi,Giải,Cúp,Huy chương,Vua,Hoàng hậu,Công chúa,Hoàng tử,Lính,Tướng,Pháo,Mã,' +
    'Xe tăng,Súng,Kiếm,Khiên,Giáp,Mũ,Nón,Áo,Quần,Váy,Giày,Dép,Tất,Găng,Khăn,Cà vạt,Nút,Kim,Chỉ,Kéo,' +
    'Dao,Thớt,Nồi,Chảo,Bát,Đĩa,Đũa,Thìa,Cốc,Chai,Nắp,Rượu,Bia,Trà,Cà phê,Sữa,Đường,Muối,Tiêu,Ớt,' +
    'Tỏi,Hành,Gừng,Chanh,Cam,Táo,Chuối,Dừa,Mít,Xoài,Dưa,Bí,Bầu,Ngô,Lúa,Gạo,Cơm,Phở,Bánh,Kẹo,' +
    'Kem,Trứng,Gà,Vịt,Cá,Tôm,Cua,Ốc,Mực,Bò,Trâu,Lợn,Dê,Ngựa,Chó,Mèo,Chuột,Hổ,Sư tử,Voi,' +
    'Khỉ,Gấu,Rắn,Rồng,Phượng,Rùa,Ếch,Chim,Đại bàng,Cú,Quạ,Bướm,Ong,Kiến,Nhện,Muỗi,Sâu,Cánh,Lông,Sừng,' +
    'Đuôi,Móng,Răng,Lưỡi,Mắt,Mũi,Tai,Miệng,Môi,Tóc,Râu,Cổ,Vai,Tay,Ngón,Chân,Gối,Lưng,Bụng,Tim,' +
    'Gan,Máu,Xương,Da,Bóng,Vợt,Lưới,Gôn,Sân khấu,Nhạc,Đàn,Trống,Kèn,Chuông,Múa,Hát,Vũ,Xiếc,Hề,Ma,' +
    'Phù thủy,Thiên thần,Quỷ,Thần,Phật,Chùa,Tháp,Lâu đài,Pháo đài,Tù,Cảnh sát,Bác sĩ,Y tá,Đầu bếp,Thợ,Nông dân,Ngư dân,Phi công,Gián điệp,Thám tử,' +
    'Cướp,Kho báu,Bản đồ,La bàn,Đồng hồ,Lịch,Ngày,Đêm,Sáng,Tối,Xuân,Hạ,Thu,Đông,Tết,Trung thu,Lì xì,Pháo hoa,Lồng đèn,Mặt nạ,' +
    'Bóng bay,Quà,Nơ,Hoa,Hồng,Sen,Mai,Đào,Cúc,Tre,Trúc,Thông,Cây,Rễ,Quả,Hạt,Mầm,Gai,Cỏ,Rêu,' +
    'Nấm,Đảo,Hang,Thác,Suối,Đèo,Đồi,Đồng,Ruộng,Làng,Phố,Thành phố,Thủ đô,Biên giới,Châu Âu,Châu Phi,Nhật,Hàn,Mỹ,Pháp,' +
    'Thụy Điển,Hà Nội,Sài Gòn,Huế,Hội An,Đà Lạt,Sa Pa,Hạ Long,Mekong,Internet,Mạng,Web,Chuột máy tính,Màn hình,Phím,Loa,Micro,Robot,Vệ tinh,Không gian,' +
    'Hành tinh,Lỗ đen,Sao chổi,Thiên thạch,Ánh sáng,Bóng tối,Sương,Khói,Bụi,Băng,Kim cương,Ngọc,Ruby,Nhẫn,Vòng,Dây chuyền,Bông tai,Vương miện,Ngai,Lệnh,' +
    'Luật,Tòa án,Thẩm phán,Bằng chứng,Vân tay,Dấu chân,Bí mật,Mật khẩu,Mã,Số,Chữ,Câu,Tên,Họ,Bóng ma,Giấc mơ,Ác mộng,Ký ức,Tình yêu,Hôn,' +
    'Cưới,Nhẫn cưới,Đám,Tang,Mộ,Xác,Xương rồng,Sa mạc,Ốc đảo,Lạc đà,Kim tự tháp,Xác ướp,Cầu vồng,Sấm,Sét,Động đất,Núi lửa,Sóng thần,Lũ,Hạn').split(',');
  const uniq = [...new Set(WORDS.map(w => w.trim()).filter(Boolean))];
  const api = { WORDS: uniq };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MatmaWords = api;
})(typeof self !== 'undefined' ? self : this);
