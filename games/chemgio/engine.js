/* Chém Gió: a comedy stage of funny answers and votes (our take on the Quiplash genre). Pure state machine on the room (s.cg).
   Rounds 1 and 2 (stages per round):
     intro   the round card (a beat, a few seconds).
     write   every player gets 2 prompts and types an answer to each (one prompt goes to two players, so there are as many
             prompts as players). Clock writeSec: at zero an unanswered prompt gets a canned answer, marked "hết giờ".
             Everyone done → a short beat (the last ✓ shows), then the first head-to-head.
     vote    one prompt at a time: its two answers, anonymous; everyone except the two authors taps the one they like (they may
             change their mind until the end). Clock voteSec. Everyone voted → a short beat, then the show.
             Two identical answers ("Trùng ý") skip the vote: nobody scores.
     show    the votes land one by one (roses), the loser gets tomatoes, then the authors are revealed (loser first, winner last).
             Points: each vote 100 × round; the winner +100 × round; every vote (2+ voters) "Bão Gió!" +250 × round.
     board   the scores after the round, rows sliding into the new order.
   Round 3 (Chung kết): everyone answers the SAME prompt; then every answer is shown (anonymous) and each player gives roses
   (3; 2 at 4 players, 1 at 3) to answers that are not their own; 200 a rose, +300 for the most roses. The reveal goes from
   the fewest roses to the most, each author unmasked in turn. Then the end: the most points wins.
   Browser: window.ChemGio = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  /* ---------- the prompts: [prompt, a bot answer, another bot answer]. {ai} = a player at the table ---------- */
  const PROMPTS = [
    // ăn uống
    ['Món ăn nên bị cấm bán sau 11 giờ đêm', 'Mì tôm trứng, vì không ai cưỡng nổi', 'Bánh tráng nướng, kẻ phá diet'],
    ['Tên quán phở nghe là biết không nên ăn', 'Phở Chú Ba Tiêu Chảy', 'Phở Gà Đã Từng Bay'],
    ['Thứ kỳ lạ nhất bạn từng chấm vào nước mắm', 'Bánh quy Cosy', 'Dưa hấu, và tôi không hối hận'],
    ['Topping trà sữa mới mà không ai dám gọi', 'Trân châu mắm tôm', 'Thạch rau má sầu riêng'],
    ['Câu cô bán bún chửi khách mà khách vẫn quay lại', 'Ăn nhanh còn về, quán đông!', 'Lại thằng không ăn hành!'],
    ['Món ăn vặt cổng trường xứng đáng được UNESCO công nhận', 'Bò bía, đã nuôi cả một thế hệ sâu răng', 'Xoài lắc, môn thể thao quốc gia'],
    ['Điều không nên nói khi đi ăn lẩu lần đầu với ai đó', 'Em ăn hết phần anh rồi', 'Anh hay nhúng cả đũa vào nồi lắm'],
    ['Thứ duy nhất bạn biết nấu', 'Nước sôi, nhưng sôi rất đều', 'Trứng chiên ba mặt'],
    ['Món Việt khiến bạn Tây rơi nước mắt', 'Mắm tôm, khóc vì cảm động', 'Ớt hiểm, khóc rồi xin thêm'],
    ['Ghi chú khi đặt đồ ăn khiến shipper bật cười', 'Giao nhẹ tay, em đang buồn', 'Cho thêm tương ớt và lời động viên'],
    ['Tên món cơm văn phòng nghe thật sang chảnh', 'Cơm tấm sườn bì chả bản giới hạn', 'Gà kho gừng sốt nỗi nhớ'],
    ['Điều đáng sợ nhất khi đi ăn buffet', 'Bàn bên cạnh mang hộp đựng về', 'Bước lên cân sáng hôm sau'],
    ['Thứ tiếp theo nên được chiên giòn', 'Bánh flan', 'Bài tập về nhà'],
    ['Vị kem mới mà thế giới đang cần', 'Kem cơm tấm', 'Kem nước mía sầu riêng'],
    ['Lời khuyên ăn uống của mẹ mà không ai làm theo', 'Ăn rau trước đi con', 'Đừng uống đá, viêm họng'],
    ['Món nhậu nên có trong thực đơn Michelin', 'Khô mực, kèm một lời nói dối với vợ', 'Ốc luộc, ăn bằng cây tăm của bếp trưởng'],
    ['Điều xảy ra khi bạn gọi "như cũ" ở quán quen', 'Cô chủ quán hỏi lại: "Ai đây?"', 'Ra món của khách bàn bên'],
    ['Thứ bạn giấu trong tủ đông "để dành"', 'Ba hộp chả giò từ hồi mẹ sang', 'Một cục đá có hình trái tim'],
    // gia đình
    ['Câu mẹ nói khi bạn về nhà sau ba tháng', 'Sao ốm vậy con, mà mập vậy?', 'Con cắt tóc ở đâu mà tội vậy?'],
    ['Điều bố hay làm khi cầm điều khiển TV', 'Ngủ, nhưng không cho đổi kênh', 'Xem thời sự ba lần một ngày'],
    ['Tin nhắn nhóm Zalo gia đình mà ai cũng sợ', 'Mai cả nhà về quê nha', 'Bác gửi bài: ăn gì để sống 100 tuổi'],
    ['Thứ mẹ cất trong tủ lạnh mà không ai dám đụng', 'Hộp kem chứa cá kho', 'Bịch đá từ năm 2015'],
    ['Câu bà ngoại khen mà nghe như chửi', 'Dạo này con phúc hậu ghê', 'Mập mạp vậy là có phước'],
    ['Điều tuyệt đối không được nói trước mặt mẹ', 'Con chưa ăn gì', 'Con bỏ việc rồi, nhưng vui lắm'],
    ['Biệt danh ở nhà xấu hổ nhất', 'Bé Bự', 'Cu Tí, năm nay 32 tuổi'],
    ['Món đồ trong nhà mẹ dùng để "dạy con"', 'Cây chổi lông gà', 'Dép tổ ong, ném rất chuẩn'],
    ['Câu hỏi của họ hàng khiến bạn muốn độn thổ', 'Con định nuôi con chó đó tới bao giờ?', 'Ủa, con vẫn làm chỗ cũ hả?'],
    ['Món quà bố mẹ thật sự muốn nhưng không nói ra', 'Con về ở nhà một tháng', 'Mật khẩu Netflix của con'],
    ['Thứ mẹ vẫn giữ từ hồi bạn còn bé', 'Cái răng sữa trong hộp thuốc', 'Giấy khen học sinh tiên tiến'],
    ['Câu bố nói khi ngồi sau xe bạn chở', 'Thắng, thắng, THẮNG!', 'Hồi xưa bố đạp xe còn nhanh hơn'],
    ['Điều anh chị em ruột làm giỏi nhất', 'Mách mẹ', 'Mượn đồ rồi quên luôn'],
    ['Điều bố làm khi lần đầu dùng smartphone', 'Gửi sticker hoa sen cho cả danh bạ', 'Gõ toàn chữ in hoa như đang quát'],
    // Tết
    ['Lời chúc Tết thật lòng nhất', 'Chúc năm nay ít họp hơn', 'Chúc ai cũng có bồ, trừ tôi'],
    ['Lý do bạn sợ về quê ăn Tết', 'Rửa hai trăm cái chén', 'Bị bắt hát karaoke với chú Tư'],
    ['Thứ trong bao lì xì làm bạn thất vọng nhất', 'Tờ hai nghìn mới cứng', 'Tờ giấy ghi "nợ"'],
    ['Món ngày Tết mà ai cũng chừa lại', 'Mứt gừng', 'Dưa hành mặn chát'],
    ['Trò chơi Tết mới nên thay bầu cua', 'Né câu hỏi họ hàng', 'Đoán ai lì xì bằng chuyển khoản'],
    ['Lời nói dối kinh điển mùa Tết', 'Con có bồ rồi, đang bận', 'Năm nay con không lấy lì xì đâu'],
    ['Bí mật của nồi bánh chưng nhà bạn', 'Mua ngoài chợ rồi bóc nhãn', 'Nhân toàn mỡ, lá toàn tình'],
    ['Câu hỏi khó trả lời nhất khi đi chúc Tết', 'Con là con ai ấy nhỉ?', 'Năm nay được thưởng bao nhiêu?'],
    ['Điều kiêng ngày mùng 1 mà bạn vẫn làm', 'Quét nhà vì bẩn quá', 'Ăn vụng thịt kho trước giờ cúng'],
    ['Tiết mục văn nghệ đêm giao thừa không ai muốn xem', 'Bé út đọc thơ mười lăm phút', 'Bác cả kể lại chuyện năm 1985'],
    ['Câu Táo Quân năm nay sẽ nói', 'Thần xin báo cáo: dân vẫn kêu nóng', 'Giá vàng lại lên rồi, bệ hạ'],
    ['Điều xảy ra khi bạn đi chúc Tết nhà người ấy lần đầu', 'Bị bắt uống rượu với bác cả', 'Gọi nhầm tên mẹ cô ấy'],
    // Việt Nam
    ['Điều chỉ có ở Sài Gòn', 'Mưa mười lăm phút, ngập ba tiếng', 'Cà phê bệt công viên lúc 11 giờ đêm'],
    ['Điều chỉ có ở Hà Nội', 'Trà đá vỉa hè bàn chuyện quốc gia', 'Người bán phở khó tính hơn khách'],
    ['Thứ bạn tìm thấy dưới yên xe máy', 'Áo mưa từ năm 2019', 'Nửa ổ bánh mì hoá thạch'],
    ['Thứ bá đạo nhất bạn từng thấy chở trên xe máy', 'Một nhà năm người và con chó', 'Nguyên cái tủ lạnh, đang mở'],
    ['Câu chú xe ôm nói khi bạn trả giá', 'Thôi lên đi, coi như làm từ thiện', 'Xăng giờ mắc lắm con ơi'],
    ['Câu trên biển hiệu quán nhậu nghe rất cuốn', 'Không say không về, say cũng không về', 'Nhậu trước, tính tiền sau'],
    ['Lời khuyên tệ nhất cho người mới về Việt Nam chơi', 'Cứ băng qua đường, xe sẽ né', 'Ớt này không cay đâu'],
    ['Thứ duy nhất ở Việt Nam luôn đúng giờ', 'Cô bán xôi đầu hẻm', 'Hoá đơn tiền điện'],
    ['Điều xảy ra nếu Thánh Gióng sống thời nay', 'Bị phạt vì ngựa sắt không biển số', 'Làm TikTok ăn bảy nong cơm'],
    ['Lý do thật sự Lạc Long Quân và Âu Cơ chia tay', 'Cãi nhau Tết về quê bên nào', 'Một trăm đứa con, ai chịu nổi'],
    // Stockholm: người Việt ở Thụy Điển
    ['Trời tối lúc 3 giờ chiều, việc đầu tiên bạn làm', 'Ăn tối lần một', 'Thắp nến, giả vờ đang Giáng Sinh'],
    ['Câu bạn nói khi xếp hàng Systembolaget chiều thứ Sáu', 'Cả Stockholm định nhậu tới Giáng Sinh à?', 'Ở quê tôi bia giao tận nhà lúc 2 giờ sáng'],
    ['Lý do Systembolaget đóng cửa sớm', 'Để dân Thụy Điển kịp hối hận', 'Nhân viên cũng phải đi nhậu chứ'],
    ['Từ đồng nghiệp Thụy Điển nói mà bạn vẫn chưa hiểu', 'Fredagsmys, tưởng là tên món ăn', 'Mysigt, hình như là ngồi im'],
    ['Món Việt bạn mang đi fika khiến cả phòng sốc', 'Chè đậu đỏ, họ tưởng súp', 'Bánh da lợn: "kanelbulle màu xanh"'],
    ['Câu cô giáo SFI hỏi mà bạn trả lời sai bét', 'Hur mår du? Dạ, 35 tuổi', 'Vad heter du? Dạ, phở bò'],
    ['Lý do mẹ gọi video từ Việt Nam lúc 3 giờ sáng giờ Thụy Điển', 'Muốn xem tuyết qua camera', 'Hỏi con ăn cơm chưa'],
    ['Thứ mẹ nhất quyết gửi sang dù bạn đã từ chối', 'Năm ký khô mực', 'Một cái chảo gang'],
    ['Thứ bạn nhét vào thùng gửi về Việt Nam', 'Marabou cho cả họ', 'Một tuýp Kalles Kaviar để trêu bố'],
    ['Điều người Việt ở Stockholm làm khi có nắng', 'Bỏ làm ra công viên nằm', 'Chụp mặt trời như người nổi tiếng'],
    ['Câu bạn nói lần đầu thấy tuyết', 'Đá bào miễn phí kìa!', 'Ủa, sao nó không ngọt?'],
    ['Điều ở Midsommar mà không ai báo trước cho bạn', 'Phải nhảy ếch quanh cây cột', 'Cá trích ngâm, ba bữa một ngày'],
    ['Tên quán phở Việt ở Stockholm nghe là muốn vào', 'Phở Chờ Xe Buýt', 'Phở Ấm Bụng Tháng Một'],
    ['Cách giải thích Tết cho đồng nghiệp Thụy Điển', 'Như Midsommar nhưng có lì xì', 'Ba ngày ăn, ba tháng giảm cân'],
    ['Điều bạn nhớ về Việt Nam khi chờ đèn đỏ ở Stockholm', 'Được chen lên trước', 'Tiếng còi xe, nghe như nhạc'],
    ['Câu người Thụy Điển nói khi được mời ăn mắm tôm', 'Rất… thú vị', 'Đây là món ăn hay thử thách?'],
    ['Lý do bạn học SFI ba năm vẫn chưa xong', 'Cứ tới chữ "sju" là tắt tiếng', 'Đi học chủ yếu vì fika'],
    ['Thứ bạn luôn mang theo mùa đông Stockholm', 'Vitamin D và hy vọng', 'Ba đôi găng, mất hai'],
    ['Điều bạn làm mà hàng xóm Thụy Điển ghét nhất', 'Giặt đồ sai giờ đã đặt', 'Chiên cá lúc 9 giờ tối'],
    ['Câu tiếng Thụy Điển duy nhất bạn nói trôi chảy', 'Förlåt, jag förstår inte', 'Tack, hej då, chạy liền'],
    ['Tháng Một ở Stockholm giống như', 'Một cuộc họp kéo dài 31 ngày', 'Ngồi trong tủ lạnh tắt đèn'],
    ['Câu bạn nói khi sếp Thụy Điển bảo "4 giờ rồi, về đi"', 'Ở Việt Nam giờ này mới khởi động', 'Em về liền trước khi anh đổi ý'],
    ['Thứ bạn mua ở IKEA dù không cần', 'Ba cây nến và một con cá sấu bông', 'Xúc xích 10 kronor, ăn cho bõ công'],
    ['Lý do người Thụy Điển không ngồi cạnh ai trên xe buýt', 'Sợ bị hỏi chuyện', 'Ghế trống là quyền con người'],
    // công sở
    ['Câu sếp nói lúc 5 giờ 59 chiều', 'Em ơi, có việc gấp xíu', 'Mình họp nhanh năm phút thôi'],
    ['Lý do xin nghỉ phép bá đạo nhất', 'Mèo nhà em thất tình', 'Em phải đi rước trăng'],
    ['Điều bạn thật sự làm trong họp online', 'Tắt cam, ăn mì', 'Để ảnh mình gật đầu thay'],
    ['Tên nhóm chat công ty không có sếp', 'Hội Chờ Thứ Sáu', 'Nói Xấu Sếp Official'],
    ['Câu hỏi của bạn ở cuối buổi phỏng vấn', 'Công ty có cho mang mèo theo không?', 'Ghế ở đây có ngả được không ạ?'],
    ['KPI mới cho dân văn phòng', 'Không than mệt quá ba lần một ngày', 'Trả lời email trong vòng một tuần'],
    ['Kỹ năng ghi trong CV mà không ai kiểm chứng được', 'Đánh máy bằng ý nghĩ', 'Chịu được sếp khó tính'],
    ['Thứ đồng nghiệp hay "mượn" trong tủ lạnh văn phòng', 'Hộp sữa chua có ghi tên tôi', 'Cơm hộp của người khác'],
    ['Email gửi cả công ty trước khi nghỉ việc', 'Tạm biệt, cái máy in là của tôi', 'Mật khẩu wifi là tên con mèo của sếp'],
    ['Lý do đi làm muộn mà sếp không cãi được', 'Em bị kẹt thang máy với định mệnh', 'Xe em bị chó rượt'],
    ['Chế độ đãi ngộ mới mà ai cũng muốn', 'Họp nào cũng có bánh', 'Thứ Hai được nghỉ'],
    ['Điều xảy ra ở tiệc tất niên công ty', 'Sếp ôm micro hai tiếng', 'Kế toán say và kể hết bí mật'],
    ['Câu bạn nói khi bị gọi tên trong họp mà chẳng nghe gì', 'Dạ, em đồng ý với anh', 'Mạng em lag quá anh ơi'],
    ['Nghề nghiệp mới trong tương lai', 'Người xếp hàng mua bánh hộ', 'Chuyên viên seen tin nhắn'],
    ['Hội chứng mới của dân văn phòng', 'Sợ tin nhắn "em rảnh không?"', 'Nghiện gõ "oke anh"'],
    ['Thứ bạn nghe thấy trong đầu khi chạy deadline', 'Nhạc phim hành động', 'Tiếng mẹ: "Thấy chưa?"'],
    // hẹn hò
    ['Câu thả thính sến nhất bạn từng nghe', 'Em là wifi à, sao anh thấy kết nối', 'Anh khỏi cần GPS, có em dẫn lối'],
    ['Dấu hiệu buổi hẹn đầu sẽ thảm hoạ', 'Rủ đi uống trà đá rồi chia đôi', 'Mẹ cô ấy đi cùng'],
    ['Thứ không nên đăng Facebook sau khi chia tay', 'Mười hai bài nhạc buồn liên tục', 'Ảnh chụp màn hình tin nhắn'],
    ['Lý do chia tay nhảm nhất', 'Ăn phở không chịu cho hành', 'Nhắn "ok" mà không có chấm than'],
    ['Tên app hẹn hò dành cho người Việt', 'Tinder Mắm', 'Ế Ơi Là Ế'],
    ['Câu trả lời khi crush nhắn "Ngủ chưa?"', 'Ngủ rồi, đây là tin nhắn tự động', 'Chưa, đang đếm cừu tên em'],
    ['Món quà Valentine tệ nhất', 'Một ký hành tây', 'Thẻ cào mười nghìn'],
    ['Điều thật sự nên ghi trong hồ sơ hẹn hò', 'Cao 1m70 (khi đi dép)', 'Thích du lịch (trên YouTube)'],
    ['Câu nói khiến bố người ấy ghét bạn ngay', 'Con chưa có việc nhưng có ước mơ', 'Bác ơi cho con mượn tiền'],
    ['Lời cầu hôn kiểu Việt Nam', 'Về ở chung cho đỡ tiền phòng nha', 'Mẹ anh bảo phải là em'],
    ['Câu trả lời khi người yêu hỏi "Em mập không?"', 'Anh bị cận, không thấy gì', 'Em đẹp nhất là lúc đang đói'],
    ['Địa điểm hẹn hò rẻ nhất', 'Siêu thị, ăn thử miễn phí', 'Đi bộ, không mua gì'],
    ['Bí mật của các cặp yêu nhau mười năm', 'Không ai còn muốn chọn quán', 'Chia chăn rất bất công'],
    ['Câu thần chú để quên người cũ', 'Block, block, block', 'Mở nhạc Sơn Tùng thật to'],
    // mạng xã hội, điện thoại
    ['Bài đăng Facebook lúc 2 giờ sáng', 'Có ai còn thức không?', 'Đời là bể khổ, tôi là con cá'],
    ['Thông báo điện thoại làm tim bạn đập nhanh nhất', 'Mẹ: "Gọi lại ngay"', 'Ngân hàng: −5.000.000đ'],
    ['Thứ bạn tìm Google mà không muốn ai biết', 'Cách giả vờ đọc sách', 'Cách khóc mà không sưng mắt'],
    ['Caption sống ảo kinh điển', 'Đi để trở về', 'Bình yên là khi…'],
    ['Tên wifi hàng xóm mà bạn không dám kết nối', 'Trả tiền rồi hãy dùng', 'Nhà Này Có Chó'],
    ['Lý do thật sự bạn không trả lời tin nhắn', 'Đã trả lời trong đầu rồi', 'Đang soạn, ba ngày rồi'],
    ['Video TikTok tiếp theo sẽ viral', 'Bà ngoại nhảy See Tình', 'Mèo biết nói "Dạ"'],
    ['Tính năng mới mà Zalo nên có', 'Tự động rời nhóm "Cả nhà thương nhau"', 'Nút giả vờ mất sóng'],
    ['Bình luận dạo trên mạng mà ai cũng đọc rồi', 'Ai xem năm 2026 điểm danh', 'Hóng phần 2, chưa đọc phần 1'],
    ['Mật khẩu của bạn là gì? (đừng nói thật)', '123456, đã đổi thành 1234567', 'TenCrush2009'],
    ['Điều xảy ra nếu bạn mất điện thoại một ngày', 'Đọc được nửa cuốn sách', 'Nói chuyện với người thật'],
    ['Tên kênh YouTube của bố bạn', 'Bố Kể Chuyện Ngày Xưa', 'Câu Cá Cùng Ba Hùng'],
    // trường lớp
    ['Lý do không làm bài tập hay nhất', 'Chó nhà hàng xóm ăn mất', 'Em làm rồi nhưng để quên trong mơ'],
    ['Câu cô giáo nói nhiều nhất', 'Lớp này ồn nhất trường', 'Cả lớp chịu phạt vì một bạn'],
    ['Thứ học sinh giấu trong hộc bàn', 'Bánh tráng trộn', 'Truyện Conan tập 47'],
    ['Môn học mà trường nên dạy', 'Đóng thuế không khóc', 'Từ chối họ hàng mà vẫn được lì xì'],
    ['Điều kinh khủng nhất trong buổi họp phụ huynh', 'Cô đưa mẹ xem bài hai điểm', 'Mẹ gặp mẹ của crush'],
    ['Câu ghi trong lưu bút lớp 12', 'Đừng quên tao nha mày', 'Chúc mày ế dài dài'],
    ['Tên một loại phao thi đẳng cấp', 'Phao cứu sinh hạng thương gia', 'Sách giáo khoa thu nhỏ 1:100'],
    ['Lời thề hồi cấp 3 mà bạn đã phá', 'Không bao giờ uống rượu', 'Tối nào cũng học bài'],
    // tiền bạc
    ['Khoản chi bạn không bao giờ khai với mẹ', 'Mười hai ly trà sữa một tuần', 'Cà phê 70 nghìn một ly'],
    ['Cách làm giàu nhanh nhất', 'Bán nước ở cổng Systembolaget', 'Cho thuê người yêu dịp Tết'],
    ['Điều bạn làm khi sếp khen bạn trước cả phòng', 'Hỏi lại: anh nói em hả?', 'Chụp màn hình cuộc họp gửi mẹ'],
    ['Lý do cuối tháng không còn đồng nào', 'Shopee sale 12.12', 'Ngày nào cũng gọi đồ ăn'],
    ['Câu bạn nói khi tới lượt trả tiền', 'Ủa, tao tưởng mày bao', 'Để tao đi vệ sinh xíu'],
    ['Mã giảm giá bạn mơ ước', 'Miễn phí ship trọn đời', 'Giảm 100% tiền nhà tháng này'],
    // du lịch
    ['Điều mệt nhất khi đi du lịch với cả họ', 'Dừng ăn ở quán quen của bác Tư', 'Chụp ba trăm tấm ảnh nhóm'],
    ['Thứ người Việt luôn mang khi ra nước ngoài', 'Nồi cơm điện, đi đâu cũng mang', 'Dầu gió xanh'],
    ['Câu tiếng Anh duy nhất bạn dùng khi đi Thái', 'How much? Discount?', 'No spicy, okay?'],
    ['Điều đầu tiên bạn làm khi tới khách sạn', 'Tìm mật khẩu wifi', 'Gom hết dầu gội mini'],
    ['Thứ trong vali bạn khi về từ Đà Lạt', 'Mứt dâu cho cả xóm', 'Năm cái áo len chưa mặc'],
    // linh tinh
    ['Siêu năng lực vô dụng nhất', 'Biết trước mất điện hai giây', 'Ngửi được mùi wifi'],
    ['Tên con chó nghe sang nhất xóm', 'Bánh Bao Đại Tướng', 'Lu Lu Hoàng Thượng'],
    ['Nếu mèo nhà bạn biết nói, câu đầu tiên là', 'Cơm đâu?', 'Tao biết hết bí mật của mày'],
    ['Câu tệ nhất có thể nghe ở phòng nha khoa', 'Ủa, cái răng này của ai?', 'Bác sĩ đang tập sự'],
    ['Lời nói dối bạn nói nhiều nhất', 'Tao đang trên đường tới rồi', 'Mai tao bắt đầu tập gym'],
    ['Bài karaoke cần bị cấm hát vĩnh viễn', 'Nắm Lấy Tay Anh', 'Bất cứ bài nào có đoạn rap'],
    ['Tên nghe như một hội kín', 'Hội Ăn Ké Tiệc', 'Liên Minh Không Rửa Chén'],
    ['Điều bạn hối hận nhất sáng hôm sau buổi nhậu', 'Hứa bao cả bàn lần sau', 'Nhắn "anh nhớ em" cho tổng đài'],
    ['Thứ nên có ở mọi đám cưới Việt', 'Phong bì có mã QR', 'Ghế massage khi chờ cô dâu'],
    ['Phim Việt sắp ra rạp', 'Bố Già 7: Bố Già Nữa', 'Mẹ Chồng Đến Từ Sao Hoả'],
    ['Điều xảy ra khi bạn ngủ quên trên xe buýt', 'Tỉnh dậy ở Uppsala', 'Được bác tài nhận làm con nuôi'],
    ['Luật mới bạn muốn ban hành', 'Cấm hỏi thu nhập trong bữa cơm', 'Mặt trời phải mọc trước 9 giờ'],
    ['Từ mới trong từ điển tiếng Việt năm 2030', 'Lướt-sầu: lướt mạng tới 3 giờ sáng', 'Ế-pro'],
    ['Bí quyết sống lâu của ông bà', 'Không đọc bình luận Facebook', 'Ăn mặn và la con cháu'],
    ['Câu bạn nói với cái máy giặt khi nó kêu to', 'Bình tĩnh, mày làm được', 'Lại nữa hả mày?'],
    ['Điều cơ thể bạn làm sau tuổi 25', 'Đau lưng vì hắt xì', 'Kêu răng rắc khi đứng dậy'],
    ['Câu bạn nói với thợ cắt tóc rồi hối hận', 'Anh cắt gì cũng được', 'Tỉa nhẹ thôi'],
    ['Điều không ai nói cho bạn biết về tuổi 30', 'Một ly bia, hai ngày mệt', 'Nhạc của bạn thành "nhạc xưa"'],
    ['Thứ ma quỷ sợ nhất', 'Tiếng mẹ gọi dậy đi học', 'Chuông Zalo lúc nửa đêm'],
    ['Hình phạt cho người bật loa ngoài trên xe buýt', 'Phải hát theo hết bài', 'Nghe nhạc sàn của bác tài ba tiếng'],
    ['Điều tuyệt nhất khi làm người lớn', 'Ăn kem trước bữa cơm', 'Tự mua Lego, không cần lý do'],
    ['Lời xin lỗi kém chân thành nhất', 'Sorry nha, mà tại mày', 'Xin lỗi nếu bạn thấy tổn thương'],
    ['Câu bạn muốn hét lên giữa công viên', 'TÔI KHÔNG MUỐN ĐI HỌP!', 'AI ĂN SỮA CHUA CỦA TÔI?'],
    ['Điều đầu tiên bạn làm khi mất điện', 'Mở tủ lạnh ăn kem kẻo chảy', 'Ra đường xem nhà ai còn đèn'],
    ['Tên một tiệm cắt tóc khiến bạn chạy mất dép', 'Tóc Đẹp Hay Không Là Do Số', 'Salon Cắt Lỡ Tay'],
    ['Điều khó nói nhất trong nhóm bạn thân', 'Mày còn nợ tao 200 nghìn', 'Bồ mày hơi kỳ'],
    // {ai}: một người ở bàn
    ['Điều {ai} làm đầu tiên nếu trúng số', 'Mua nhà ở Södermalm, rồi phá sản', 'Biến mất, đổi số điện thoại'],
    ['Biệt danh mới của {ai}', 'Thánh Seen Không Rep', 'Chiến Thần Chốt Đơn Lúc 2 Giờ Sáng'],
    ['Lý do {ai} luôn tới trễ', 'Đang chọn áo từ ba tiếng trước', 'Đi nhầm hướng tàu điện, lần thứ năm'],
    ['Bí mật đen tối của {ai}', 'Ăn phở không có rau', 'Vẫn like ảnh người cũ lúc 2 giờ sáng'],
    ['Câu {ai} nói nhiều nhất trong nhóm chat', 'Haha (mặt không cười)', 'Ủa, gì vậy?'],
    ['Nghề nghiệp thật sự của {ai}', 'Điệp viên nhưng hay bị lộ', 'Reviewer quán ăn không công'],
    ['Món {ai} gọi ở mọi quán', 'Cơm sườn, mãi mãi cơm sườn', 'Trà đá, vì đang tiết kiệm'],
    ['Tựa phim về cuộc đời {ai}', 'Người Gọi Món Cuối Cùng', 'Ăn Xong Rồi Tính'],
    ['Thứ {ai} sẽ mang ra đảo hoang', 'Sạc dự phòng và chai tương ớt', 'Một cái gương'],
    ['Câu {ai} nói khi say', 'Mai tao mời, tao thề', 'Tao hát được tông nữ nha'],
    ['Tài năng ẩn giấu của {ai}', 'Ngủ được mọi tư thế', 'Ăn cay không chớp mắt'],
    ['Thứ {ai} đang giấu trong điện thoại', 'Ba nghìn tấm selfie', 'Nhóm chat nói xấu nhóm này'],
    ['Lý do {ai} vẫn còn ế', 'Tiêu chuẩn: giống idol Hàn', 'Trả lời tin nhắn sau ba ngày'],
    ['Điều {ai} làm nếu được làm sếp một ngày', 'Cho cả công ty về lúc 2 giờ', 'Họp tám tiếng liên tục'],
    ['Bài karaoke tủ của {ai}', 'Em Gái Mưa, tông nữ', 'Bài nào qua miệng cũng thành bolero'],
    ['Quà sinh nhật hoàn hảo cho {ai}', 'Mười cái đồng hồ báo thức', 'Một năm cà phê miễn phí'],
    ['Câu {ai} sẽ nói ở đám cưới của mình', 'Phong bì để ở đâu vậy?', 'Cuối cùng cũng có người chịu'],
    ['Điều {ai} làm lúc 3 giờ sáng', 'Xem review đồ ăn', 'Đăng story buồn'],
    ['Nếu {ai} là một món ăn', 'Bánh tráng trộn: lộn xộn mà ai cũng mê', 'Ớt hiểm: nhỏ mà ai đụng cũng khóc'],
    ['Điều {ai} sẽ làm khi bị kẹt thang máy', 'Livestream luôn', 'Ăn hết đồ ăn vặt trong túi'],
    ['Lời khuyên tình yêu từ {ai}', 'Cứ seen đi, nó sẽ quay lại', 'Yêu ai thì yêu, nhớ bao ăn'],
    ['Lý do {ai} bị đuổi khỏi quán karaoke', 'Giành micro với nhân viên', 'Được 100 điểm rồi đòi máy trả tiền'],
    ['Điều {ai} làm khi thấy tuyết đầu mùa', 'Nằm xuống làm thiên thần tuyết, rồi kẹt', 'Bắt đầu đếm ngày tới tháng Năm'],
    ['Món {ai} mang tới mọi buổi fika', 'Kanelbulle mua ở Pressbyrån, giả vờ tự làm', 'Bánh bò, cả phòng tranh nhau']
  ];
  // the final: everyone answers the same prompt; the bots have a pocketful of lines for each
  const FINALS = [
    ['Tiêu đề báo ngày mai về buổi tụ tập tối nay', 'Nhóm bạn chơi game tới sáng, hàng xóm mất ngủ', 'Một người thắng, cả nhóm cay', 'Cảnh sát tới, ở lại chơi luôn',
      'Phát hiện nhóm bạn không ai chịu về', 'Chủ nhà mất trắng tủ lạnh', 'Cuộc chiến giành micro kéo dài 4 tiếng', 'Nhóm chat sập vì quá nhiều meme', 'Tìm thấy một chiếc dép, chủ nhân vẫn bí ẩn', 'Hàng xóm gọi cảnh sát, cảnh sát xin vào chơi', 'Kỷ lục: 9 người, 1 nồi lẩu, 0 người rửa chén'],
    ['Một câu khiến cả phòng im phăng phắc', 'Ai trả tiền hôm nay?', 'Tao có tin vui: tao mua nhà', 'Ủa, ai mở nhóm chat cũ ra đọc vậy?', 'Mai tụi mình đi làm lúc 7 giờ nha',
      'Tao không thích lẩu', 'Wifi hết rồi', 'Đồ ăn là tao nấu đó', 'Mẹ tao đang tới', 'Tao vừa đọc lại tin nhắn nhóm năm 2018', 'Ủa, ai còn nợ tiền vé tháng trước?'],
    ['Một câu trong bài hát Tết mới', 'Xuân sang, ví mỏng, lòng càng mỏng', 'Mùng một về nhà, mùng hai trốn nhà', 'Lì xì cho con, con hứa không tiêu', 'Bánh chưng ơi, sao mày nặng ký vậy',
      'Pháo hoa trên Zoom, cả nhà ôm laptop', 'Năm mới bình an, đừng ai hỏi han', 'Mẹ gửi bánh chưng, hải quan giữ ăn Tết', 'Xuân này con không về, vé đắt quá mẹ ơi', 'Mẹ ơi con béo, đừng chê con nha', 'Câu đối tự lắp, thiếu một chữ như đồ IKEA'],
    ['Người ngoài hành tinh nghĩ gì khi lần đầu thấy nhóm này', 'Giống loài này giao tiếp bằng meme', 'Họ ăn liên tục, không nghỉ', 'Ai cũng nói, không ai nghe',
      'Bắt cóc người này về thì phải nuôi ăn tốn lắm', 'Đây là hành tinh của trà sữa', 'Sao họ chụp ảnh đồ ăn trước khi ăn?', 'Mang về nghiên cứu: không, cảm ơn', 'Tụi mình nên quay lại năm sau', 'Tại sao họ cãi nhau 30 phút chỉ để chọn quán?', 'Mỗi người một điện thoại, không ai nhìn nhau'],
    ['Châm ngôn sống của nhóm này', 'Ăn trước, tính sau', 'Ai rửa chén người đó thắng', 'Chia đều, trừ người gọi tôm hùm', 'Có drama thì gọi, không thì thôi',
      'Một người kể, chín người sửa', 'Ai đặt bàn người đó trả', 'Nói ít, ăn nhiều', 'Sống chậm, rep chậm hơn', 'Bia hết thì về, bia còn thì ở', 'Cứ vui đi, mai tính'],
    ['Tin nhắn cuối cùng trước khi điện thoại sập nguồn', 'Tới rồi nè, ra mở cửa', 'Đừng gọi nữa, tao…', 'Chuyển khoản rồi nha, kiểm tra đi', 'Anh yêu em, nhưng đang 1%',
      'Mai nói tiếp, giờ tao đi', 'Lỡ gửi nhầm cho sếp, xoá giùm tao', 'Đừng nói với mẹ tao', 'Tao thắng rồi, chụp màn hình đi', 'Pin còn đủ cho một câu: ăn gì?', 'Tao để quên chìa khoá trong…'],
    ['Lời khuyên cho chính bạn mười năm trước', 'Đừng cắt kiểu tóc đó', 'Mua cổ phiếu đi, đừng mua giày', 'Học bơi, sau này cần', 'Thoa kem chống nắng mỗi ngày',
      'Người đó không đáng đâu', 'Đừng đăng ảnh đó lên Facebook', 'Ngủ sớm đi, sau này hết được ngủ', 'Học tiếng Thụy Điển từ bây giờ', 'Mua áo khoác dày hơn mày nghĩ', 'Đừng nói "lần cuối" với bất cứ thứ gì'],
    ['Lý do nhóm này nên có show truyền hình riêng', 'Drama nhiều hơn phim Hàn', 'Ai cũng tưởng mình là nhân vật chính', 'Nội dung có sẵn, khỏi viết kịch bản', 'Chi phí ăn uống tự túc',
      'Mỗi tập là một lần cãi chọn quán', 'Khán giả sẽ thấy mình bình thường', 'Đã quay sẵn 3.000 story', 'Diễn viên không cần trả cát-xê', 'Mỗi tập kết thúc bằng một món nợ', 'Có sẵn nhạc phim: tiếng cãi nhau'],
    ['Dòng chữ trên bia mộ của bạn', 'Đã từng đúng giờ một lần', 'Ở đây yên tĩnh, cuối cùng', 'Ở đây có wifi không?', 'Đang tải… 99%',
      'Đã nói rồi mà không ai nghe', 'Nghỉ trưa, chiều quay lại', 'Xin đừng gửi tin nhắn thoại', 'Ở đây không ai hỏi bao giờ lấy vợ', 'Đã trả hết nợ, trừ nợ ngủ', 'Tôi đã nói là ăn ít muối mà'],
    ['Tên món ăn mới được phát minh tối nay', 'Mì xào bí mật của chủ nhà', 'Lẩu Gì Cũng Được', 'Cơm chiên còn lại của hôm qua', 'Snack trộn tất cả',
      'Bánh mì kẹp kanelbulle', 'Gà rán sốt "ai làm rơi"', 'Salad lá thơm nhà hàng xóm', 'Phở bò ăn liền phiên bản tuyệt vọng', 'Kimbap xúc xích IKEA', 'Bánh tráng trộn kiểu Bắc Âu'],
    ['Khẩu hiệu du lịch Thụy Điển viết bởi người Việt', 'Lạnh nhưng có fika', 'Đến mùa hè, nhớ mãi mùa đông', 'Trời sáng 20 tiếng, ngủ không nổi',
      'Ở đây ai cũng xếp hàng, kể cả chim', 'Lagom cái gì cũng vừa, trừ giá bia', 'Mua nến đi, tháng 12 cần', 'Đất nước của nội thất tự lắp', 'Mặt trời: có, thỉnh thoảng', 'Tháng 7 đẹp lắm, 11 tháng kia thì thôi', 'Lạnh tới mức kem cũng ấm hơn'],
    ['Điều bạn nói nếu được lên thời sự 30 giây', 'Mẹ ơi con lên TV nè', 'Ai nhặt được ví tôi thì trả lại', 'Tôi không liên quan, tôi chỉ đi ngang', 'Gửi lời chào tới SFI lớp 3B',
      'Tôi muốn nói với người ấy: trả áo khoác cho tôi', 'Hãy mua bánh bò của nhà tôi', 'Ủa, đang quay thật hả?', 'Cảm ơn mặt trời đã ghé', 'Tôi đang đói, ai mời ăn thì inbox', 'Đừng nói với sếp tôi đang ở đây'],
    ['Lý do tối nay không ai chịu về sớm', 'Ván cuối, thề là ván cuối', 'Đồ ăn chưa hết', 'Ngoài trời âm 10 độ', 'Ai về trước bị nói xấu',
      'Tàu cuối đi rồi, coi như ở lại', 'Đang có drama, chưa hết tập', 'Áo khoác bị ai mặc nhầm mất rồi', 'Về nhà cũng chỉ lướt điện thoại', 'Chưa ai dám là người đầu tiên đứng dậy', 'Chủ nhà đã khoá cửa, vô tình thôi'],
    ['Nếu nhóm này mở quán ăn, tên quán là', 'Quán Gọi Thêm Một Món', 'Lẩu Drama', 'Phở Hôm Nay Ai Trả', 'Cơm Nhà Ai Đó',
      'Quán Ăn Rồi Tính', 'Bếp Không Ai Rửa Chén', 'Bún Bò Bắc Âu', 'Trà Đá Âm Độ', 'Quán Hết Món Từ Tám Giờ', 'Nhà Hàng Tự Lắp Ráp'],
    ['Cách chắc ăn nhất để thắng trò chơi này', 'Hối lộ bằng bánh bò', 'Viết bậy, nhưng không quá bậy', 'Gửi chủ nhà một thùng bia', 'Giả vờ khóc lúc bầu',
      'Viết đúng tên người đang thắng', 'Làm người khác cười trước khi họ bầu', 'Rút điện cái TV', 'Đọc to câu của mình rồi nháy mắt', 'Bầu cho mình bằng điện thoại của người khác', 'Viết câu nào cũng có chữ "mẹ"'],
    ['Câu nói nổi tiếng của bạn mà chưa ai trích dẫn', 'Mai tao làm', 'Tao nói rồi mà', 'Ăn gì cũng được', 'Năm phút nữa tao tới',
      'Cái này rẻ mà', 'Lần cuối nha', 'Để tao nghĩ đã', 'Tao không giận, tao chỉ buồn', 'Đi chơi đi, tiền tính sau', 'Tao biết một quán ngon lắm'],
    ['Một bí mật về người ngồi bên trái bạn', 'Lén ăn hết bịch snack', 'Đang giả vờ hiểu luật', 'Vừa đổi tên wifi nhà mình thành tên crush', 'Có tài khoản Facebook thứ hai',
      'Chưa từng xem hết một bộ phim', 'Khóc khi xem quảng cáo IKEA', 'Biết hát hết bài Táo Quân', 'Vẫn chưa trả sách thư viện từ 2019', 'Ngủ gật trong phòng họp, ngày nào cũng vậy', 'Lén thêm đường vào cà phê đen'],
    ['Lời khuyên cho người Việt mới sang Stockholm', 'Mua áo khoác trước, mua tình yêu sau', 'Đừng nói to trên tàu điện', 'Đặt giờ giặt đồ ngay hôm nay',
      'Xin số chợ Á gần nhất', 'Học chữ "lagom" trước chữ "hej"', 'Đừng hỏi lương đồng nghiệp', 'Mùa hè ngắn lắm, đừng ngủ', 'Mang theo nồi cơm điện, không tin thì thôi', 'Tháng 11 tới tháng 2: đừng nhìn đồng hồ', 'Muốn ăn phở ngon thì phải tự nấu']
  ];
  // when nobody wrote anything (time ran out, a player left) or a bot runs out of lines
  const FALLBACK = ['Hỏi mẹ tôi đi', 'Câu này để tối về suy nghĩ', 'Bánh mì. Câu trả lời luôn là bánh mì', 'Xin phép không trả lời vì lý do tế nhị',
    'Như người yêu cũ: không nhắc tới', 'Cái này phải hỏi chị Google', 'Nước mắm, lúc nào cũng là nước mắm', 'Thôi để mai tính',
    'Tôi chỉ tới đây vì đồ ăn', 'Một ly trà đá và sự im lặng', 'Đang nghĩ… vẫn đang nghĩ', 'Bí mật quốc gia', 'Như mọi khi: mì gói',
    'Đi vệ sinh xíu, quay lại liền', 'Câu trả lời nằm trong tim bạn', 'Hên xui', 'Để tôi gọi tổng đài hỏi', 'Giống bố tôi: im lặng và gật đầu',
    'Một con mèo đội nón lá', 'Ráng lên, câu sau tôi trả lời hay', 'Cho tôi xin một quyền trợ giúp'];

  function make(E) {
    const DEFAULTS = { writeSec: 90, voteSec: 20 };
    const OPTS_OK = { writeSec: [60, 90, 120], voteSec: [15, 20, 30] };
    const MAXLEN = 60, ROUNDS = 3;
    const INTRO_MS = 3400;            // the round card
    const DONE_MS = 900;              // a phase finishes on screen: the last ✓ lands first (NAM-NGU §5b)
    const BOARD_MS = 7200;            // the scores after a round
    // the head-to-head: the votes land one by one, a beat, the loser's author, the winner's author, then it holds
    const VOTE_LEAD = 800, VOTE_STEP = 420, REVEAL_GAP = 1200, SHOW_HOLD = 3000, JINX_MS = 5600, JINX_AT = 1900;
    // the final reveal: from the fewest roses to the most; the last three take longer
    const FS_LEAD = 1100, FS_STEP = 1300, FS_BIG = 2300, FS_HOLD = 3400;
    const PTS = { vote: [0, 100, 200], win: [0, 100, 200], sweep: [0, 250, 500], rose: 200, top: 300 };
    const showTimes = (n, jinx) => {
      if (jinx) return { votesEnd: 0, splatAt: 0, loserAt: JINX_AT, winnerAt: JINX_AT, end: JINX_MS };
      const votesEnd = VOTE_LEAD + n * VOTE_STEP, loserAt = votesEnd + REVEAL_GAP, winnerAt = loserAt + REVEAL_GAP;
      return { votesEnd, splatAt: votesEnd + 250, loserAt, winnerAt, end: winnerAt + SHOW_HOLD };
    };
    const fshowTimes = n => { const at = []; let t = FS_LEAD; for (let i = 0; i < n; i++) { at.push(t); t += i >= n - 3 ? FS_BIG : FS_STEP; } return { at, end: t + FS_HOLD }; };
    const rosesFor = nAns => Math.max(1, Math.min(3, nAns - 2));

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.cgOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const writeMs = (s, r) => (r === ROUNDS ? Math.round(opts(s).writeSec * 2 / 3) : opts(s).writeSec) * 1000;
    // the same words, give or take accents, case and punctuation: a "Trùng ý"
    const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
    function clean(t) {
      t = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
      return Array.from(t).slice(0, MAXLEN).join('').trim();
    }
    const addScore = (s, n, x) => { const p = byName(s, n); if (!p) return; p.score += x; p.chips = p.score; s.cg.gain[n] = (s.cg.gain[n] || 0) + x; };
    const stat = (s, n, k, v) => { const st = s.cg.stats[n] || (s.cg.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Cần ít nhất 3 người';
      if (names.length > 10) return 'Chém Gió dành cho 3–10 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      s.cg = { round: 0, stage: 'intro', used: [], usedF: [], prompts: [], order: [], cur: 0, voters: [], votes: {}, res: null, beat: null,
        deadline: null, stageAt: 0, hist: [], gain: {}, before: {}, final: null, stats: {}, pairs: {}, winners: [], why: null };
      log(s, '🎤 Chém Gió · ' + names.length + ' người');
      toIntro(s, Date.now(), 1);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.cg = null; return E.again(s); }

    /* ---------- dealing the prompts ---------- */
    function pickPrompt(s, pool, used) {
      const free = pool.map((_, i) => i).filter(i => used.indexOf(i) < 0);
      const i = free.length ? free[rnd(free.length)] : rnd(pool.length);
      used.push(i); return pool[i];
    }
    // {ai} is a player at the table, never one of the two who answer it
    function fill(s, t, not) {
      if (t.indexOf('{ai}') < 0) return t;
      const l = live(s).map(p => p.name), ok = l.filter(n => not.indexOf(n) < 0), list = ok.length ? ok : l;
      return t.replace('{ai}', list[rnd(list.length)]);
    }
    const pairKey = (a, b) => [a, b].sort().join('|');
    function deal(s) {
      const g = s.cg, names = live(s).map(p => p.name), n = names.length;
      // the prompts go round a circle: prompt j to seats j and j+1, so everyone answers two; round 2 avoids round 1's pairs
      let best = null, bestScore = 1e9;
      for (let t = 0; t < 40; t++) {
        const perm = shuffle(names.slice());
        const sc = perm.reduce((a, x, j) => a + (g.pairs[pairKey(x, perm[(j + 1) % n])] ? 1 : 0), 0);
        if (sc < bestScore) { best = perm; bestScore = sc; if (!sc) break; }
      }
      g.prompts = best.map((a, j) => {
        const b = best[(j + 1) % n], pr = pickPrompt(s, PROMPTS, g.used);
        g.pairs[pairKey(a, b)] = 1;
        return { text: fill(s, pr[0], [a, b]), bot: [pr[1], pr[2]], by: [a, b], ans: [null, null], flip: rnd(2) };
      });
      // the head-to-heads in an order where nobody plays twice in a row (when the table allows it)
      let ord = null, ordScore = 1e9;
      for (let t = 0; t < 60; t++) {
        const o = shuffle(g.prompts.map((_, i) => i));
        let sc = 0; for (let i = 1; i < o.length; i++) { const A = g.prompts[o[i - 1]].by, B = g.prompts[o[i]].by; if (A.some(x => B.indexOf(x) >= 0)) sc++; }
        if (sc < ordScore) { ord = o; ordScore = sc; if (!sc) break; }
      }
      g.order = ord; g.cur = 0;
    }
    function dealFinal(s) {
      const g = s.cg, pr = pickPrompt(s, FINALS, g.usedF);
      g.final = { text: fill(s, pr[0], []), bot: pr.slice(1), ans: {}, order: [], roses: {}, sent: [], res: null, R: 0 };
    }

    /* ---------- the flow ---------- */
    function toIntro(s, now, r) {
      const g = s.cg;
      g.round = r; g.stage = 'intro'; g.beat = null; g.stageAt = now; g.deadline = now + INTRO_MS; g.gain = {}; g.res = null; g.votes = {}; g.voters = [];
      g.before = {}; s.players.forEach(p => { g.before[p.name] = p.score; });
      if (r < ROUNDS) deal(s); else dealFinal(s);
      log(s, r < ROUNDS ? '🎤 Vòng ' + r : '👑 Chung kết');
      ev(s, { type: 'round', round: r });
    }
    function toWrite(s, now) {
      const g = s.cg; g.stage = 'write'; g.beat = null; g.stageAt = now; g.deadline = now + writeMs(s, g.round);
      ev(s, { type: 'write', round: g.round });
    }
    // what a player still has to write: prompt indices (rounds 1–2) or the final
    const todo = (s, n) => {
      const g = s.cg;
      if (g.round === ROUNDS) return g.final && !g.final.ans[n] ? ['f'] : [];
      return g.prompts.map((p, i) => (p.by.indexOf(n) >= 0 && !p.ans[p.by.indexOf(n)] ? i : -1)).filter(i => i >= 0);
    };
    const allWritten = s => live(s).every(p => !todo(s, p.name).length);
    function beat(s, now, then) { const g = s.cg; g.beat = { at: now, until: now + DONE_MS, then }; g.deadline = g.beat.until; }
    function fallbackFor(s, taken) {
      const used = taken.map(norm), free = FALLBACK.filter(t => used.indexOf(norm(t)) < 0);
      return free.length ? free[rnd(free.length)] : FALLBACK[rnd(FALLBACK.length)];
    }
    // time is up (or a player left): every empty answer gets a canned line, marked
    function autoFill(s, only) {
      const g = s.cg;
      if (g.round === ROUNDS) {
        s.players.forEach(p => { if ((!only || only === p.name) && !g.final.ans[p.name] && (!p.gone || only)) {
          g.final.ans[p.name] = { text: fallbackFor(s, Object.keys(g.final.ans).map(k => g.final.ans[k].text)), auto: true }; stat(s, p.name, 'auto'); } });
        return;
      }
      g.prompts.forEach(pr => pr.by.forEach((n, k) => { if ((!only || only === n) && !pr.ans[k]) {
        pr.ans[k] = { text: fallbackFor(s, pr.ans.filter(Boolean).map(a => a.text)), auto: true }; stat(s, n, 'auto'); } }));
    }
    function afterWrite(s, now) {
      const g = s.cg;
      if (g.round === ROUNDS) toFvote(s, now); else toVote(s, now, 0);
    }
    function toVote(s, now, k) {
      const g = s.cg, pr = g.prompts[g.order[k]];
      g.cur = k; g.stage = 'vote'; g.beat = null; g.stageAt = now; g.votes = {}; g.res = null;
      g.voters = live(s).map(p => p.name).filter(n => pr.by.indexOf(n) < 0);
      const jinx = norm(pr.ans[0].text) === norm(pr.ans[1].text);
      ev(s, { type: 'vote', k, n: g.order.length, jinx });
      if (jinx || !g.voters.length) { toShow(s, now, jinx); return; }
      g.deadline = now + opts(s).voteSec * 1000;
    }
    const side = (pr, d) => (pr.flip ? 1 - d : d);   // display side d (0 left/top, 1 right/bottom) → the prompt's answer index
    function toShow(s, now, jinx) {
      const g = s.cg, pr = g.prompts[g.order[g.cur]], r = g.round;
      const authors = [pr.by[side(pr, 0)], pr.by[side(pr, 1)]];
      const lists = [[], []]; Object.keys(g.votes).forEach(n => lists[g.votes[n]].push(n));
      const nv = [lists[0].length, lists[1].length], tot = nv[0] + nv[1];
      const win = jinx || nv[0] === nv[1] ? -1 : nv[0] > nv[1] ? 0 : 1;
      const sweep = !jinx && win >= 0 && tot >= 2 && nv[1 - win] === 0;
      const pts = [0, 1].map(d => jinx ? 0 : nv[d] * PTS.vote[r] + (win === d ? PTS.win[r] : 0) + (sweep && win === d ? PTS.sweep[r] : 0));
      // the order the votes land: the two sides take turns, the bigger side's extra votes come last (who leads stays open)
      const lo = win < 0 ? 0 : 1 - win, hi = 1 - lo, seq = [];
      for (let i = 0; i < Math.max(nv[0], nv[1]); i++) { if (lists[lo][i]) seq.push({ who: lists[lo][i], d: lo }); if (lists[hi][i]) seq.push({ who: lists[hi][i], d: hi }); }
      const t = showTimes(seq.length, jinx);
      authors.forEach((n, d) => { addScore(s, n, pts[d]); stat(s, n, 'votes', nv[d]); stat(s, n, 'against', nv[1 - d]); if (win === d) stat(s, n, 'wins'); if (sweep && win === d) stat(s, n, 'sweeps'); if (jinx) stat(s, n, 'jinx'); });
      g.res = { authors, votes: lists, seq, nv, win, sweep, jinx: !!jinx, pts, t, tomatoes: win < 0 ? 0 : Math.min(6, nv[win] - nv[1 - win]) };
      g.hist.push({ round: r, k: g.cur, text: pr.text, a: [0, 1].map(d => ({ name: authors[d], text: pr.ans[side(pr, d)].text, auto: !!pr.ans[side(pr, d)].auto, dice: !!pr.ans[side(pr, d)].dice, votes: nv[d], pts: pts[d] })), win, sweep, jinx: !!jinx, voters: tot });
      g.stage = 'show'; g.beat = null; g.stageAt = now; g.deadline = now + t.end;
      log(s, jinx ? '🤝 Trùng ý: ' + authors.join(' & ') : win < 0 ? '⚖️ Hoà ' + nv[0] + '–' + nv[1] : (sweep ? '🌪️ Bão Gió! ' : '🌹 ') + authors[win] + ' thắng ' + nv[win] + '–' + nv[1 - win]);
      ev(s, { type: 'show', k: g.cur, win, sweep, jinx: !!jinx, nv: nv.slice(), authors: authors.slice(), n: seq.length, seq: seq.map(x => x.d) });
    }
    function afterShow(s, now) {
      const g = s.cg;
      if (g.cur + 1 < g.order.length) { toVote(s, now, g.cur + 1); return; }
      toBoard(s, now);
    }
    function toBoard(s, now) {
      const g = s.cg; g.stage = 'board'; g.beat = null; g.stageAt = now; g.deadline = now + BOARD_MS; g.res = null;
      ev(s, { type: 'board', round: g.round });
    }
    function toFvote(s, now) {
      const g = s.cg, f = g.final;
      f.order = shuffle(Object.keys(f.ans)); f.roses = {}; f.sent = []; f.R = rosesFor(f.order.length);
      g.stage = 'fvote'; g.beat = null; g.stageAt = now; g.deadline = now + Math.max(30, opts(s).voteSec * 2) * 1000;
      ev(s, { type: 'fvote', n: f.order.length });
    }
    const allSent = s => live(s).every(p => s.cg.final.sent.indexOf(p.name) >= 0);
    function toFshow(s, now) {
      const g = s.cg, f = g.final, count = {}, from = {};
      f.order.forEach(n => { count[n] = 0; from[n] = []; });
      Object.keys(f.roses).forEach(v => (f.roses[v] || []).forEach(i => { const n = f.order[i]; if (n == null) return; count[n]++; from[n].push(v); }));
      const most = Math.max(0, ...f.order.map(n => count[n]));
      // the fewest roses first, the most last; within a tie a time-out line first, then an unedited 🎲 line, a written line last,
      // so the reveal never ends on a canned line when a real one ties with it; the crown skips canned lines that tie with a real one
      const lvl = n => { const a = f.ans[n] || {}; return a.auto ? 0 : a.dice || FALLBACK.indexOf(a.text) >= 0 ? 1 : 2; };
      const realTop = most > 0 && f.order.some(n => count[n] === most && lvl(n) === 2);
      const isTop = n => most > 0 && count[n] === most && (!realTop || lvl(n) === 2);
      const seq = shuffle(f.order.slice()).sort((a, b) => count[a] - count[b] || lvl(a) - lvl(b)).map(n => ({ i: f.order.indexOf(n), who: n, roses: count[n], from: from[n].slice(),
        top: isTop(n), pts: count[n] * PTS.rose + (isTop(n) ? PTS.top : 0) }));
      seq.forEach(x => { addScore(s, x.who, x.pts); stat(s, x.who, 'roses', x.roses); if (x.top) stat(s, x.who, 'ftop'); });
      const t = fshowTimes(seq.length);
      f.res = { seq, t, most };
      g.hist.push({ round: ROUNDS, final: true, text: f.text, a: seq.map(x => ({ name: x.who, text: f.ans[x.who].text, auto: !!f.ans[x.who].auto, dice: !!f.ans[x.who].dice, votes: x.roses, pts: x.pts, top: x.top })) });
      g.stage = 'fshow'; g.beat = null; g.stageAt = now; g.deadline = now + t.end;
      log(s, '👑 Chung kết: ' + seq.filter(x => x.top).map(x => x.who).join(', ') + ' nhiều hoa nhất');
      ev(s, { type: 'fshow', n: seq.length, top: seq.filter(x => x.top).map(x => x.who) });
    }
    function finish(s, why) {
      const g = s.cg; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || null; g.stageAt = Date.now();
      const ranked = s.players.slice().sort((a, b) => b.score - a.score);
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } p.place = place; });
      g.winners = ranked.filter(p => p.place === 1).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, '🏆 ' + g.winners.join(', ') + ' là Vua Chém Gió');
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.cg, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, 'host'); return null; }
      if (g.beat) return 'Chờ chút';
      if (msg.type === 'answer') {
        if (g.stage !== 'write') return 'Chưa tới lúc viết';
        const t = clean(msg.text); if (!t) return 'Viết gì đó đã';
        if (g.round === ROUNDS) {
          if (g.final.ans[name]) return 'Bạn đã gửi rồi';
          g.final.ans[name] = { text: t, auto: false, dice: !!msg.dice };
        } else {
          const pi = msg.p == null ? todo(s, name)[0] : +msg.p, pr = g.prompts[pi];
          if (!pr || pr.by.indexOf(name) < 0) return 'Câu này không phải của bạn';
          const k = pr.by.indexOf(name); if (pr.ans[k]) return 'Bạn đã trả lời câu này';
          pr.ans[k] = { text: t, auto: false, dice: !!msg.dice };
        }
        ev(s, { type: 'answered', who: name, left: todo(s, name).length });
        if (allWritten(s)) beat(s, now, 'write');
        return null;
      }
      if (msg.type === 'vote') {
        if (g.stage !== 'vote') return 'Chưa tới lúc bầu';
        if (g.voters.indexOf(name) < 0) return 'Câu của bạn, ngồi im nha';
        const d = +msg.pick; if (d !== 0 && d !== 1) return 'Chọn một câu';
        const first = !(name in g.votes); g.votes[name] = d;
        if (first) ev(s, { type: 'voted', who: name });
        if (g.voters.every(n => n in g.votes)) beat(s, now, 'vote');
        return null;
      }
      if (msg.type === 'rose') {
        if (g.stage !== 'fvote') return 'Chưa tới lúc tặng hoa';
        const f = g.final; if (f.sent.indexOf(name) >= 0) return 'Bạn đã gửi phiếu';
        const i = +msg.i; if (!(i >= 0 && i < f.order.length)) return 'Không có câu này';
        if (f.order[i] === name) return 'Không tự tặng hoa cho mình';
        const mine = f.roses[name] || (f.roses[name] = []), j = mine.indexOf(i);
        if (j >= 0) mine.splice(j, 1); else { if (mine.length >= f.R) return 'Hết hoa rồi'; mine.push(i); }
        return null;
      }
      if (msg.type === 'send') {
        if (g.stage !== 'fvote') return 'Chưa tới lúc gửi';
        const f = g.final; if (f.sent.indexOf(name) >= 0) return null;
        if ((f.roses[name] || []).length < f.R) return 'Tặng hết ' + f.R + ' bông hồng đã';
        f.sent.push(name); ev(s, { type: 'sent', who: name });
        if (allSent(s)) beat(s, now, 'fvote');
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.cg;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { const then = g.beat.then; g.beat = null; if (then === 'write') afterWrite(s, now); else if (then === 'vote') toShow(s, now, false); else if (then === 'fvote') toFshow(s, now); return true; }
      if (g.stage === 'intro') { toWrite(s, now); return true; }
      if (g.stage === 'write') { autoFill(s); log(s, '⏰ Hết giờ viết'); afterWrite(s, now); return true; }
      if (g.stage === 'vote') { toShow(s, now, false); return true; }
      if (g.stage === 'show') { afterShow(s, now); return true; }
      if (g.stage === 'board') { toIntro(s, now, g.round + 1); return true; }
      if (g.stage === 'fvote') { toFshow(s, now); return true; }
      if (g.stage === 'fshow') { finish(s, null); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.cg && s.cg.deadline ? [s.cg.deadline] : []);
    function needed(s) {
      const g = s.cg; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'write') return live(s).map(p => p.name).filter(n => todo(s, n).length);
      if (g.stage === 'vote') return g.voters.filter(n => !(n in g.votes) && byName(s, n) && !byName(s, n).gone);
      if (g.stage === 'fvote') return live(s).map(p => p.name).filter(n => g.final.sent.indexOf(n) < 0);
      return [];
    }
    function botMove(s, name) {
      const g = s.cg; if (!g || s.phase !== 'play' || g.beat) return null;
      if (g.stage === 'write') {
        const l = todo(s, name); if (!l.length) return null;
        if (g.round === ROUNDS) {
          const taken = Object.keys(g.final.ans).map(k => norm(g.final.ans[k].text));
          const free = g.final.bot.filter(t => taken.indexOf(norm(t)) < 0);
          const pick = free.length ? free[rnd(free.length)] : fallbackFor(s, Object.keys(g.final.ans).map(k => g.final.ans[k].text));
          return { type: 'answer', text: pick };
        }
        const pr = g.prompts[l[0]], k = pr.by.indexOf(name), other = pr.ans[1 - k];
        let t = pr.bot[k]; if (other && norm(other.text) === norm(t)) t = pr.bot[1 - k];
        if (other && norm(other.text) === norm(t)) t = fallbackFor(s, [other.text]);
        return { type: 'answer', p: l[0], text: t };
      }
      if (g.stage === 'vote') {
        if (g.voters.indexOf(name) < 0 || name in g.votes) return null;
        const pr = g.prompts[g.order[g.cur]], auto = [0, 1].map(d => !!pr.ans[side(pr, d)].auto);
        if (auto[0] !== auto[1] && Math.random() < 0.75) return { type: 'vote', pick: auto[0] ? 1 : 0 }; // a canned line rarely beats a real one
        // a little taste: the longer, more worked line wins a bit more often
        const len = [0, 1].map(d => pr.ans[side(pr, d)].text.length);
        return { type: 'vote', pick: Math.random() < 0.5 + Math.max(-0.15, Math.min(0.15, (len[0] - len[1]) / 100)) ? 0 : 1 };
      }
      if (g.stage === 'fvote') {
        const f = g.final; if (f.sent.indexOf(name) >= 0) return null;
        const mine = f.roses[name] || [];
        if (mine.length < f.R) {
          const can = f.order.map((n, i) => i).filter(i => f.order[i] !== name && mine.indexOf(i) < 0);
          const real = can.filter(i => !f.ans[f.order[i]].auto), list = real.length && Math.random() < 0.8 ? real : can;
          return list.length ? { type: 'rose', i: list[rnd(list.length)] } : { type: 'send' };
        }
        return { type: 'send' };
      }
      return null;
    }
    // a player who leaves keeps the seat; their empty answers get a canned line, their vote is not waited for
    function kick(s, name) {
      const g = s.cg, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      const now = Date.now();
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.beat) return null;
      if (g.stage === 'write' || g.stage === 'intro') { autoFill(s, name); if (g.stage === 'write' && allWritten(s)) beat(s, now, 'write'); }
      else if (g.stage === 'vote') { g.voters = g.voters.filter(n => n !== name); if (!g.voters.length || g.voters.every(n => n in g.votes)) beat(s, now, 'vote'); }
      else if (g.stage === 'fvote') { if (allSent(s)) beat(s, now, 'fvote'); }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.cg || { prompts: [], order: [], voters: [], votes: {}, hist: [], gain: {}, before: {}, stats: {}, winners: [] };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage, over = s.phase === 'over';
      const done = n => st === 'write' ? !todo(s, n).length : st === 'vote' ? n in g.votes : st === 'fvote' ? g.final.sent.indexOf(n) >= 0 : false;
      let match = null, fin = null, mine = [];
      if (s.cg && (st === 'vote' || st === 'show')) {
        const pr = g.prompts[g.order[g.cur]];
        match = { k: g.cur, n: g.order.length, text: pr.text,
          ans: [0, 1].map(d => ({ text: pr.ans[side(pr, d)] ? pr.ans[side(pr, d)].text : '', auto: !!(pr.ans[side(pr, d)] || {}).auto, dice: !!(pr.ans[side(pr, d)] || {}).dice, mine: !!me && pr.by[side(pr, d)] === me.name })),
          voters: g.voters.slice(), voted: st === 'vote' ? Object.keys(g.votes) : [], myVote: me && me.name in g.votes ? g.votes[me.name] : null,
          canVote: !!me && st === 'vote' && !g.beat && g.voters.indexOf(me.name) >= 0, res: st === 'show' ? JSON.parse(JSON.stringify(g.res)) : null };
      }
      if (s.cg && g.final && g.round === ROUNDS) {
        const f = g.final, show = st === 'fvote' || st === 'fshow' || over;
        fin = { text: f.text, R: f.R || 0, mineAns: me && f.ans[me.name] ? f.ans[me.name].text : null,
          ans: show ? f.order.map((n, i) => ({ i, text: f.ans[n].text, auto: !!f.ans[n].auto, dice: !!f.ans[n].dice, mine: !!me && n === me.name })) : [],
          myRoses: me && f.roses[me.name] ? f.roses[me.name].slice() : [], sent: !!me && f.sent.indexOf(me.name) >= 0, nSent: f.sent.length,
          res: (st === 'fshow' || over) && f.res ? JSON.parse(JSON.stringify(f.res)) : null };
      }
      if (me && s.cg && st === 'write') {
        if (g.round === ROUNDS) {
          const f = g.final, taken = Object.keys(f.ans).filter(n => n !== me.name).map(n => norm(f.ans[n].text));
          const free = f.bot.filter(t => taken.indexOf(norm(t)) < 0), seat = s.players.indexOf(me);
          mine = [{ p: 'f', text: f.text, ans: f.ans[me.name] ? f.ans[me.name].text : null, dice: free.length ? free[seat % free.length] : null }];
        } else mine = g.prompts.map((pr, i) => ({ p: i, text: pr.text, k: pr.by.indexOf(me.name) })).filter(x => x.k >= 0)
          .map(x => ({ p: x.p, text: x.text, ans: g.prompts[x.p].ans[x.k] ? g.prompts[x.p].ans[x.k].text : null, dice: g.prompts[x.p].bot[x.k] }));
      }
      const total = { intro: INTRO_MS, write: writeMs(s, g.round || 1), vote: o.voteSec * 1000, show: g.res ? g.res.t.end : 0, board: BOARD_MS,
        fvote: Math.max(30, o.voteSec * 2) * 1000, fshow: g.final && g.final.res ? g.final.res.t.end : 0 }[st] || 0;
      return {
        gameId: 'chemgio', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, seat: i,
          done: s.cg ? done(p.name) : false, gain: g.gain[p.name] || 0, before: g.before[p.name] != null ? g.before[p.name] : p.score })),
        stage: st || null, round: g.round || 0, rounds: ROUNDS, beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null, beatThen: g.beat ? g.beat.then : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        nPrompts: (g.prompts || []).length, mine, match, final: fin, maxLen: MAXLEN, pts: PTS,
        hist: over ? JSON.parse(JSON.stringify(g.hist)) : [], stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, PROMPTS, FINALS, FALLBACK, MAXLEN, ROUNDS, INTRO_MS, DONE_MS, BOARD_MS, VOTE_LEAD, VOTE_STEP, REVEAL_GAP, SHOW_HOLD, JINX_MS, JINX_AT,
      FS_LEAD, FS_STEP, FS_BIG, FS_HOLD, PTS, showTimes, fshowTimes, rosesFor, norm, clean,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.ChemGio = make(root.Engine);
})(this);
