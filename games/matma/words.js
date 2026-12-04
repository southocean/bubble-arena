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
  // Cities Vietnamese people know: home, the diaspora, where they study, work and travel
  const CITIES = ('Hà Nội,Sài Gòn,Đà Nẵng,Huế,Hội An,Đà Lạt,Nha Trang,Vũng Tàu,Hải Phòng,Cần Thơ,Phú Quốc,Sa Pa,Hạ Long,Quy Nhơn,Phan Thiết,' +
    'Ninh Bình,Vinh,Buôn Ma Thuột,Côn Đảo,Mũi Né,Hà Giang,Châu Đốc,Pleiku,Biên Hòa,Mỹ Tho,Tokyo,Osaka,Seoul,Busan,Bangkok,Singapore,' +
    'Kuala Lumpur,Bali,Đài Bắc,Hồng Kông,Thượng Hải,Bắc Kinh,Quảng Châu,Phnôm Pênh,Siem Reap,Viêng Chăn,Paris,London,Berlin,Praha,Moscow,' +
    'Warszawa,Amsterdam,Stockholm,Rome,Sydney,Melbourne,New York,Los Angeles,Houston,San Jose,Toronto,Dubai').split(',');
  // Packs: the host picks one or more; mixing packs makes clues jump between topics. Gián Điệp's topics come in as
  // single words (both words of each pair), kept short enough for a card.
  const SW = typeof require === 'function' && typeof module !== 'undefined' ? require('../spy/words.js') : root.SpyWords;
  const short = w => w.split(' ').length <= 2 && w.length <= 11;
  const PACKS = [{ id: 'classic', name: 'Cổ điển', icon: '🗝️', words: uniq }, { id: 'city', name: 'Thành phố', icon: '🌏', words: CITIES }]
    .concat(((SW && SW.PACKS) || []).map(k => ({ id: k.id, name: k.name, icon: k.icon, words: [...new Set([].concat(...k.pairs).filter(short))] })).filter(k => k.words.length >= 12));
  const byId = {}; PACKS.forEach(k => { byId[k.id] = k; });
  const api = { WORDS: uniq, PACKS, byId, IDS: PACKS.map(k => k.id) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MatmaWords = api;
})(typeof self !== 'undefined' ? self : this);
