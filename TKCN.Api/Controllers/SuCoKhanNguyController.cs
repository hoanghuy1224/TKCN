using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using NetTopologySuite.Features;
using NetTopologySuite.Geometries;
using TKCN.Api.Data;
using TKCN.Api.Models;
using TKCN.Api.Services;

namespace TKCN.Api.Controllers;

[ApiController]
[Route("api/su-co")]
[Authorize] // Bắt buộc access token hợp lệ (Bearer), giống MapLayersController.
public class SuCoKhanNguyController(AppDbContext db, IGeoCalculator geoCalculator) : ControllerBase
{
    private static readonly GeometryFactory Wgs84Factory =
        NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);

    // Cột created_at/updated_at là "timestamp without time zone" — Npgsql từ chối ghi
    // thẳng DateTime.UtcNow vì Kind=Utc không khớp kiểu cột (yêu cầu Kind=Unspecified).
    // Vẫn dùng giờ UTC làm giá trị, chỉ bỏ tag Kind để Npgsql chấp nhận.
    private static DateTime NowForDb() => DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

    // --- DTO ---

    public record SuCoKhanNguyDto(
        long Id,
        string TenSuCo,
        string? TenChuyenBay,
        string? MucDoSuCo,
        int? DoCao,
        double? HuongBay,
        double? VanToc,
        string? DiemKhoiHanh,
        string? DiemDen,
        string? DuongBay,
        string? LoaiTauBay,
        string? DangBa,
        string? MauSacTauBay,
        string? HangHangKhong,
        double? LkpLat,
        double? LkpLon,
        string? DiaDiemSuCo,
        DateTime? ThoiGianXayRa,
        TimeOnly? GioCatCanh,
        TimeOnly? GioDuKienHaCanh,
        string? ChiTietSuCo,
        string? DieuKienKhiTuong,
        string? DiaHinh,
        string? MoTaTinBao,
        string? NguonTinBao,
        string? YDinhToLai,
        int? SoHanhKhach,
        int? SoPhiHanhDoan,
        string? SanBayDuBi,
        DateTime? CreatedAt,
        DateTime? UpdatedAt,
        // Đã tính vùng tìm kiếm hay chưa — tính riêng (không phải cột trên SuCoKhanNguy)
        // vì quan hệ 1-1 với KhuVucTimKiem; thêm vào DTO để dashboard/danh sách biết trạng
        // thái mà không phải gọi thêm GET /api/su-co/{id}/khu-vuc-tim-kiem cho từng sự cố.
        bool CoVungTimKiem);

    public record SuCoKhanNguyRequest(
        [Required] string TenSuCo,
        string? TenChuyenBay,
        string? MucDoSuCo,
        int? DoCao,
        double? HuongBay,
        double? VanToc,
        string? DiemKhoiHanh,
        string? DiemDen,
        string? DuongBay,
        string? LoaiTauBay,
        string? DangBa,
        string? MauSacTauBay,
        string? HangHangKhong,
        double? LkpLat,
        double? LkpLon,
        string? DiaDiemSuCo,
        DateTime? ThoiGianXayRa,
        TimeOnly? GioCatCanh,
        TimeOnly? GioDuKienHaCanh,
        string? ChiTietSuCo,
        string? DieuKienKhiTuong,
        string? DiaHinh,
        string? MoTaTinBao,
        string? NguonTinBao,
        string? YDinhToLai,
        int? SoHanhKhach,
        int? SoPhiHanhDoan,
        string? SanBayDuBi);

    public record ToaDoRequest([Required] double Lat, [Required] double Lon);

    // Chỉ còn phương pháp "theo hai điểm" — DiemLkp/DiemDen người dùng chấm trực tiếp
    // trên bản đồ, MoRongNM chỉ nhận 10 hoặc 15 (kiểm tra trong GeoCalculator).
    public record TinhVungTimKiemRequest(
        [Required] ToaDoRequest DiemLkp,
        [Required] ToaDoRequest DiemDen,
        [Required] double MoRongNM);

    // --- CRUD ---

    [HttpGet]
    public async Task<ActionResult<List<SuCoKhanNguyDto>>> GetAll()
    {
        // EF Core dịch .Any() lồng trong Select thành 1 subquery tương quan (correlated
        // subquery) ngay trong CÙNG 1 câu SQL — vẫn chỉ 1 lượt round-trip tới DB cho toàn
        // bộ danh sách, không phải N+1 query như gọi lại API khu-vuc-tim-kiem cho từng sự cố.
        var items = await db.SuCoKhanNguy
            .AsNoTracking()
            .OrderByDescending(s => s.Id)
            .Select(s => new
            {
                Entity = s,
                CoVungTimKiem = db.KhuVucTimKiem.Any(k => k.SuCoKhanNguyId == s.Id && k.VungTimKiem != null),
            })
            .ToListAsync();

        return Ok(items.Select(i => ToDto(i.Entity, i.CoVungTimKiem)));
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<SuCoKhanNguyDto>> GetById(long id)
    {
        var entity = await db.SuCoKhanNguy.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id);
        if (entity is null)
        {
            return NotFound();
        }

        var coVungTimKiem = await CoVungTimKiemAsync(id);
        return Ok(ToDto(entity, coVungTimKiem));
    }

    [HttpPost]
    public async Task<ActionResult<SuCoKhanNguyDto>> Create(SuCoKhanNguyRequest request)
    {
        var entity = new SuCoKhanNguy();
        ApplyRequest(entity, request);

        db.SuCoKhanNguy.Add(entity);
        await db.SaveChangesAsync();

        // Sự cố vừa tạo chắc chắn chưa có vùng tìm kiếm — khỏi cần query kiểm tra lại.
        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, ToDto(entity, coVungTimKiem: false));
    }

    [HttpPut("{id:long}")]
    public async Task<ActionResult<SuCoKhanNguyDto>> Update(long id, SuCoKhanNguyRequest request)
    {
        var entity = await db.SuCoKhanNguy.FirstOrDefaultAsync(s => s.Id == id);
        if (entity is null)
        {
            return NotFound();
        }

        ApplyRequest(entity, request);
        entity.UpdatedAt = NowForDb();
        await db.SaveChangesAsync();

        var coVungTimKiem = await CoVungTimKiemAsync(id);
        return Ok(ToDto(entity, coVungTimKiem));
    }

    private async Task<bool> CoVungTimKiemAsync(long suCoId) =>
        await db.KhuVucTimKiem.AnyAsync(k => k.SuCoKhanNguyId == suCoId && k.VungTimKiem != null);

    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        var entity = await db.SuCoKhanNguy.FirstOrDefaultAsync(s => s.Id == id);
        if (entity is null)
        {
            return NotFound();
        }

        // KhuVucTimKiem (nếu có) tự động xóa theo do FK ON DELETE CASCADE.
        db.SuCoKhanNguy.Remove(entity);
        await db.SaveChangesAsync();

        return NoContent();
    }

    // --- Vùng tìm kiếm ---

    [HttpGet("{id:long}/khu-vuc-tim-kiem")]
    public async Task<ActionResult<Feature>> GetKhuVucTimKiem(long id)
    {
        var khuVuc = await db.KhuVucTimKiem.AsNoTracking().FirstOrDefaultAsync(k => k.SuCoKhanNguyId == id);
        if (khuVuc?.VungTimKiem is null)
        {
            return NotFound();
        }

        return Ok(ToFeature(khuVuc));
    }

    [HttpPost("{id:long}/khu-vuc-tim-kiem")]
    public async Task<ActionResult<Feature>> TinhVungTimKiem(long id, TinhVungTimKiemRequest request)
    {
        var suCo = await db.SuCoKhanNguy.FirstOrDefaultAsync(s => s.Id == id);
        if (suCo is null)
        {
            return NotFound();
        }

        var toaDoLkp = Wgs84Factory.CreatePoint(new Coordinate(request.DiemLkp.Lon, request.DiemLkp.Lat));
        var diemDenD1 = Wgs84Factory.CreatePoint(new Coordinate(request.DiemDen.Lon, request.DiemDen.Lat));

        Polygon vungPolygon;
        try
        {
            vungPolygon = geoCalculator.TinhVungTheoHaiDiem(toaDoLkp, diemDenD1, request.MoRongNM);
        }
        catch (ArgumentOutOfRangeException ex)
        {
            return BadRequest(new { message = ex.Message });
        }

        var vungTimKiem = Wgs84Factory.CreateMultiPolygon([vungPolygon]);

        var khuVuc = await db.KhuVucTimKiem.FirstOrDefaultAsync(k => k.SuCoKhanNguyId == id);
        var now = NowForDb();
        if (khuVuc is null)
        {
            khuVuc = new KhuVucTimKiem { SuCoKhanNguyId = id, CreatedAt = now };
            db.KhuVucTimKiem.Add(khuVuc);
        }

        khuVuc.VungTimKiem = vungTimKiem;
        khuVuc.ToaDoLkp = toaDoLkp;
        khuVuc.DiemDenD1 = diemDenD1;
        khuVuc.MoRongHaiBen = request.MoRongNM;
        khuVuc.PhuongPhapXacDinh = 3; // Chỉ còn "theo hai điểm".
        khuVuc.UpdatedAt = now;

        await db.SaveChangesAsync();

        return Ok(ToFeature(khuVuc));
    }

    private static SuCoKhanNguyDto ToDto(SuCoKhanNguy e, bool coVungTimKiem) => new(
        e.Id,
        e.TenSuCo,
        e.TenChuyenBay,
        e.MucDoSuCo,
        e.DoCao,
        e.HuongBay,
        e.VanToc,
        e.DiemKhoiHanh,
        e.DiemDen,
        e.DuongBay,
        e.LoaiTauBay,
        e.DangBa,
        e.MauSacTauBay,
        e.HangHangKhong,
        e.ViTriLkp?.Y,
        e.ViTriLkp?.X,
        e.DiaDiemSuCo,
        e.ThoiGianXayRa,
        e.GioCatCanh,
        e.GioDuKienHaCanh,
        e.ChiTietSuCo,
        e.DieuKienKhiTuong,
        e.DiaHinh,
        e.MoTaTinBao,
        e.NguonTinBao,
        e.YDinhToLai,
        e.SoHanhKhach,
        e.SoPhiHanhDoan,
        e.SanBayDuBi,
        e.CreatedAt,
        e.UpdatedAt,
        coVungTimKiem);

    private static void ApplyRequest(SuCoKhanNguy entity, SuCoKhanNguyRequest request)
    {
        entity.TenSuCo = request.TenSuCo;
        entity.TenChuyenBay = request.TenChuyenBay;
        entity.MucDoSuCo = request.MucDoSuCo;
        entity.DoCao = request.DoCao;
        entity.HuongBay = request.HuongBay;
        entity.VanToc = request.VanToc;
        entity.DiemKhoiHanh = request.DiemKhoiHanh;
        entity.DiemDen = request.DiemDen;
        entity.DuongBay = request.DuongBay;
        entity.LoaiTauBay = request.LoaiTauBay;
        entity.DangBa = request.DangBa;
        entity.MauSacTauBay = request.MauSacTauBay;
        entity.HangHangKhong = request.HangHangKhong;
        entity.ViTriLkp = request.LkpLat is not null && request.LkpLon is not null
            ? Wgs84Factory.CreatePoint(new Coordinate(request.LkpLon.Value, request.LkpLat.Value))
            : null;
        entity.DiaDiemSuCo = request.DiaDiemSuCo;
        entity.ThoiGianXayRa = request.ThoiGianXayRa;
        entity.GioCatCanh = request.GioCatCanh;
        entity.GioDuKienHaCanh = request.GioDuKienHaCanh;
        entity.ChiTietSuCo = request.ChiTietSuCo;
        entity.DieuKienKhiTuong = request.DieuKienKhiTuong;
        entity.DiaHinh = request.DiaHinh;
        entity.MoTaTinBao = request.MoTaTinBao;
        entity.NguonTinBao = request.NguonTinBao;
        entity.YDinhToLai = request.YDinhToLai;
        entity.SoHanhKhach = request.SoHanhKhach;
        entity.SoPhiHanhDoan = request.SoPhiHanhDoan;
        entity.SanBayDuBi = request.SanBayDuBi;
    }

    // Tái dùng đúng cách serialize GeoJSON Feature như MapLayersController dùng cho
    // FeatureCollection, để FE vẽ thẳng lên bản đồ bằng react-leaflet <GeoJSON>.
    //
    // Trả kèm toạ độ LKP/điểm đến + mở rộng đã dùng để tính (không chỉ geometry) để FE
    // tự điền lại form "Vẽ vùng tìm kiếm" khi mở lại cho 1 sự cố đã có sẵn vùng — trả lời
    // câu hỏi "muốn vẽ lại vùng cũ thì làm sao": mở panel lên, form đã điền sẵn y hệt lần
    // tính trước, chỉnh gì thì chỉnh rồi tính lại (upsert, không tạo bản ghi mới).
    private static Feature ToFeature(KhuVucTimKiem khuVuc)
    {
        var attributes = new AttributesTable
        {
            { "id", khuVuc.Id },
            { "suCoKhanNguyId", khuVuc.SuCoKhanNguyId },
            { "moRongHaiBen", khuVuc.MoRongHaiBen },
            { "toaDoLkpLat", khuVuc.ToaDoLkp?.Y },
            { "toaDoLkpLon", khuVuc.ToaDoLkp?.X },
            { "diemDenD1Lat", khuVuc.DiemDenD1?.Y },
            { "diemDenD1Lon", khuVuc.DiemDenD1?.X },
            { "updatedAt", khuVuc.UpdatedAt },
        };

        return new Feature(khuVuc.VungTimKiem, attributes);
    }
}
