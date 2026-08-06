using NetTopologySuite;
using NetTopologySuite.Geometries;
using TKCN.Api.Services;

namespace TKCN.Api.Tests;

// Kiểm chứng bước buffer (Flat cap + Mitre join) thực sự cho ra hình chữ nhật, không bo
// tròn 2 đầu. Test qua TinhVungTheoHaiDiem (phương pháp duy nhất còn lại) — dựng case
// đơn giản: line thẳng theo hướng Bắc-Nam (cùng kinh độ), rồi tính tay kỳ vọng bằng
// công thức độc lập (không gọi lại code sản phẩm) để đối chiếu.
public class GeoCalculatorTests
{
    // Bán kính dùng trong công thức haversine (bearing/destination point) của GeoCalculator.
    private const double EarthRadiusHaversineMeters = 6_371_000.0;

    // Bán kính xích đạo WGS84 dùng trong công thức Web Mercator (EPSG:3857) của GeoCalculator.
    private const double EarthRadiusWebMercatorMeters = 6_378_137.0;

    private const double HaiLySangMet = 1852.0;

    private static readonly GeometryFactory Wgs84Factory =
        NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);

    private static readonly TinhVungTimKiem Calculator = new();

    [Fact]
    public void TinhVungTheoHaiDiem_MoRong10NM_ChoRaHinhChuNhat_KeoDaiCaHaiDau()
    {
        var diemLkp = Wgs84Factory.CreatePoint(new Coordinate(105.0, 10.0));
        var diemDen = Wgs84Factory.CreatePoint(new Coordinate(105.0, 11.0));
        const double moRongNM = 10;
        var banKinhMet = moRongNM * HaiLySangMet;

        // Tính tay (độc lập với code sản phẩm): hướng Bắc-Nam (kinh độ không đổi) nên
        // destination-point haversine suy giảm chính xác về lat ± (khoảng cách / bán kính
        // Trái Đất), không cần công thức đầy đủ.
        var deltaGocMoRong = RadiansToDegrees(banKinhMet / EarthRadiusHaversineMeters);
        var latLkpMoRongKyVong = diemLkp.Y - deltaGocMoRong;
        var latDenMoRongKyVong = diemDen.Y + deltaGocMoRong;

        // Nửa bề rộng buffer tính theo công thức Web Mercator: Δlon (radian) = Δx(mét) / R.
        var nuaBeRongDoKyVong = RadiansToDegrees(banKinhMet / EarthRadiusWebMercatorMeters);

        var polygon = Calculator.TinhVungTheoHaiDiem(diemLkp, diemDen, moRongNM);

        // Không bo tròn góc: buffer 1 đoạn thẳng bằng Flat cap luôn cho đúng 5 điểm
        // (4 góc + điểm đóng vòng). Round cap mặc định sẽ sinh thêm nhiều điểm cung tròn.
        Assert.Equal(5, polygon.ExteriorRing!.NumPoints);

        var envelope = polygon.EnvelopeInternal;
        Assert.Equal(latLkpMoRongKyVong, envelope.MinY, precision: 6);
        Assert.Equal(latDenMoRongKyVong, envelope.MaxY, precision: 6);
        Assert.Equal(2 * nuaBeRongDoKyVong, envelope.Width, precision: 6);

        // Diện tích hình chữ nhật = rộng * cao — nếu buffer lệch (bo tròn, sai cạnh) thì
        // diện tích thật của polygon sẽ khác đáng kể diện tích bounding box.
        var dienTichKyVong = envelope.Width * envelope.Height;
        Assert.Equal(dienTichKyVong, polygon.Area, precision: 6);
    }

    [Fact]
    public void TinhVungTheoHaiDiem_MoRong15NM_ChiKeoDaiDauDiemDen_GiuNguyenDauLkp()
    {
        var diemLkp = Wgs84Factory.CreatePoint(new Coordinate(105.0, 10.0));
        var diemDen = Wgs84Factory.CreatePoint(new Coordinate(105.0, 11.0));
        const double moRongNM = 15;
        var banKinhMet = moRongNM * HaiLySangMet;

        var deltaGocMoRong = RadiansToDegrees(banKinhMet / EarthRadiusHaversineMeters);
        var latDenMoRongKyVong = diemDen.Y + deltaGocMoRong;

        var polygon = Calculator.TinhVungTheoHaiDiem(diemLkp, diemDen, moRongNM);
        var envelope = polygon.EnvelopeInternal;

        // Đầu LKP KHÔNG được kéo dài -> cạnh dưới của vùng vẫn nằm ở đúng vĩ độ LKP gốc.
        Assert.Equal(diemLkp.Y, envelope.MinY, precision: 6);
        Assert.Equal(latDenMoRongKyVong, envelope.MaxY, precision: 6);
    }

    [Theory]
    [InlineData(5)]
    [InlineData(20)]
    public void TinhVungTheoHaiDiem_MoRongKhacNgoai10Va15_NemLoi(double moRongNM)
    {
        var diemLkp = Wgs84Factory.CreatePoint(new Coordinate(105.0, 10.0));
        var diemDen = Wgs84Factory.CreatePoint(new Coordinate(105.0, 11.0));

        Assert.Throws<ArgumentOutOfRangeException>(
            () => Calculator.TinhVungTheoHaiDiem(diemLkp, diemDen, moRongNM));
    }

    private static double RadiansToDegrees(double radians) => radians * 180.0 / Math.PI;
}
