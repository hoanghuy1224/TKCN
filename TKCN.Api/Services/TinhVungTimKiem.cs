using NetTopologySuite;
using NetTopologySuite.Geometries;
using NetTopologySuite.Geometries.Implementation;
using NetTopologySuite.Geometries.Utilities;
using NetTopologySuite.Operation.Buffer;

namespace TKCN.Api.Services;

// Chỉ cài đặt phương pháp "theo hai điểm" (PP3 của hệ thống cũ). KHÔNG làm PP1 "theo
// trạng thái máy bay", PP2 "theo đường bay" (đã bỏ theo yêu cầu — dữ liệu đường bay
// MultiLineStringZ gây phức tạp/lỗi không đáng, "theo hai điểm" đủ dùng thực tế) và
// PP4 "theo điểm và hướng".
public interface IGeoCalculator
{
    Polygon TinhVungTheoHaiDiem(Point diemLkp, Point diemDen, double moRongNM);
}

public class TinhVungTimKiem : IGeoCalculator
{
    private const double HaiLySangMet = 1852.0;

    // Bán kính xích đạo WGS84 — dùng đúng công thức Web Mercator (EPSG:3857).
    private const double EarthRadiusWebMercatorMeters = 6_378_137.0;

    // Bán kính trung bình Trái Đất — dùng cho công thức haversine (bearing/destination point).
    private const double EarthRadiusHaversineMeters = 6_371_000.0;

    private static readonly GeometryFactory Wgs84Factory =
        NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);

    public Polygon TinhVungTheoHaiDiem(Point diemLkp, Point diemDen, double moRongNM)
    {
        if (moRongNM is not (10 or 15))
        {
            throw new ArgumentOutOfRangeException(
                nameof(moRongNM), moRongNM, "moRongNM chỉ nhận giá trị 10 hoặc 15 hải lý.");
        }

        var phuongViThuan = ComputeBearingDegrees(diemLkp.Coordinate, diemDen.Coordinate);
        var diemDenMoRong = ComputeDestination(diemDen.Coordinate, phuongViThuan, moRongNM * HaiLySangMet);

        Coordinate diemLkpMoRong;
        if (moRongNM == 10)
        {
            // moRongNM = 10: kéo dài CẢ 2 đầu — đầu LKP theo phương vị ngược.
            var phuongViNguoc = NormalizeBearing(phuongViThuan + 180.0);
            diemLkpMoRong = ComputeDestination(diemLkp.Coordinate, phuongViNguoc, moRongNM * HaiLySangMet);
        }
        else
        {
            // moRongNM = 15: CHỈ kéo dài đầu điểm đến, giữ nguyên đầu LKP.
            diemLkpMoRong = diemLkp.Coordinate;
        }

        var lineWgs84 = Wgs84Factory.CreateLineString([diemLkpMoRong, diemDenMoRong]);
        var lineMet = (LineString)ProjectToWebMercator(lineWgs84);

        return BufferLineToPolygon(lineMet, moRongNM * HaiLySangMet);
    }

    // Flat cap (không bo tròn 2 đầu) + Mitre join để vùng tìm kiếm ra hình chữ nhật (2 đầu
    // vuông góc), đúng quy ước vẽ vùng tìm kiếm theo hành trình — nếu dùng Round cap mặc
    // định, 2 đầu sẽ bị bo tròn thành nửa hình tròn, sai với yêu cầu nghiệp vụ.
    internal static Polygon BufferLineToPolygon(LineString lineInMeters, double radiusMeters)
    {
        var bufferParameters = new BufferParameters
        {
            EndCapStyle = EndCapStyle.Flat,
            JoinStyle = JoinStyle.Mitre,
        };

        var vungMet = BufferOp.Buffer(lineInMeters, radiusMeters, bufferParameters);
        var vung = ProjectToWgs84(vungMet);

        return vung switch
        {
            Polygon polygon => polygon,
            MultiPolygon multiPolygon => (Polygon)multiPolygon.Geometries
                .OrderByDescending(g => g.Area)
                .First(),
            _ => throw new InvalidOperationException("Buffer không trả về Polygon hợp lệ."),
        };
    }

    // EPSG:3857 (Web Mercator) chỉ là phép chiếu hình cầu đơn giản, không cần thư viện
    // chuyển hệ toạ độ (ProjNet...) đầy đủ — tự triển khai công thức chuẩn để tránh thêm
    // dependency chỉ cho 1 phép chiếu cố định.
    private static Geometry ProjectToWebMercator(Geometry geometry)
    {
        var projected = new CoordinateRebuildingTransformer(ToWebMercatorCoordinate).Transform(geometry);
        projected.SRID = 3857;
        return projected;
    }

    private static Geometry ProjectToWgs84(Geometry geometry)
    {
        var projected = new CoordinateRebuildingTransformer(ToWgs84Coordinate).Transform(geometry);
        projected.SRID = 4326;
        return projected;
    }

    private static Coordinate ToWebMercatorCoordinate(Coordinate coord)
    {
        var x = coord.X * Math.PI / 180.0 * EarthRadiusWebMercatorMeters;
        var y = Math.Log(Math.Tan(Math.PI / 4.0 + coord.Y * Math.PI / 360.0)) * EarthRadiusWebMercatorMeters;
        // Coordinate(x, y) 2 tham số luôn tạo ra coordinate 2D thuần (không phải CoordinateZ).
        return new Coordinate(x, y);
    }

    private static Coordinate ToWgs84Coordinate(Coordinate coord)
    {
        var lon = coord.X / EarthRadiusWebMercatorMeters * 180.0 / Math.PI;
        var lat = (2.0 * Math.Atan(Math.Exp(coord.Y / EarthRadiusWebMercatorMeters)) - Math.PI / 2.0)
            * 180.0 / Math.PI;
        return new Coordinate(lon, lat);
    }

    // Dựng lại geometry với coordinate 2D hoàn toàn mới (KHÔNG mutate tại chỗ) — NTS
    // Coordinate 2D là bất biến (Z setter ném lỗi), nên đây là cách duy nhất đảm bảo kết
    // quả luôn 2D thuần, tránh Npgsql ghi vào cột geometry 2D bị PostGIS từ chối nếu lỡ
    // dính chiều Z từ input.
    private sealed class CoordinateRebuildingTransformer(Func<Coordinate, Coordinate> project) : GeometryTransformer
    {
        protected override CoordinateSequence TransformCoordinates(CoordinateSequence coords, Geometry parent)
        {
            var newCoords = new Coordinate[coords.Count];
            for (var i = 0; i < coords.Count; i++)
            {
                newCoords[i] = project(coords.GetCoordinate(i));
            }

            return CoordinateArraySequenceFactory.Instance.Create(newCoords);
        }
    }

    // Công thức bearing/destination point theo haversine trên mặt cầu — tính trực tiếp
    // trên toạ độ WGS84 (độ kinh/vĩ), KHÔNG qua Web Mercator, vì Web Mercator làm méo góc
    // ở vĩ độ cao còn haversine cho kết quả đúng trên toàn cầu.
    private static double ComputeBearingDegrees(Coordinate from, Coordinate to)
    {
        var lat1 = DegreesToRadians(from.Y);
        var lat2 = DegreesToRadians(to.Y);
        var deltaLon = DegreesToRadians(to.X - from.X);

        var y = Math.Sin(deltaLon) * Math.Cos(lat2);
        var x = Math.Cos(lat1) * Math.Sin(lat2) - Math.Sin(lat1) * Math.Cos(lat2) * Math.Cos(deltaLon);

        return NormalizeBearing(RadiansToDegrees(Math.Atan2(y, x)));
    }
    
    private static Coordinate ComputeDestination(Coordinate origin, double bearingDegrees, double distanceMeters)
    {
        var angularDistance = distanceMeters / EarthRadiusHaversineMeters;
        var bearingRad = DegreesToRadians(bearingDegrees);
        var lat1 = DegreesToRadians(origin.Y);
        var lon1 = DegreesToRadians(origin.X);

        var lat2 = Math.Asin(
            Math.Sin(lat1) * Math.Cos(angularDistance) +
            Math.Cos(lat1) * Math.Sin(angularDistance) * Math.Cos(bearingRad));

        var lon2 = lon1 + Math.Atan2(
            Math.Sin(bearingRad) * Math.Sin(angularDistance) * Math.Cos(lat1),
            Math.Cos(angularDistance) - Math.Sin(lat1) * Math.Sin(lat2));

        return new Coordinate(RadiansToDegrees(lon2), RadiansToDegrees(lat2));
    }

    private static double NormalizeBearing(double degrees) => ((degrees % 360.0) + 360.0) % 360.0;

    private static double DegreesToRadians(double degrees) => degrees * Math.PI / 180.0;

    private static double RadiansToDegrees(double radians) => radians * 180.0 / Math.PI;
}
