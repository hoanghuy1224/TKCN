using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Features;
using NetTopologySuite.Geometries;
using TKCN.Api.Data;

namespace TKCN.Api.Controllers;

[ApiController]
[Route("api/map-layers")]
[Authorize] // Bắt buộc access token hợp lệ (Bearer) mới xem được dữ liệu bản đồ.
public class MapLayersController(AppDbContext db) : ControllerBase
{
    // Whitelist đúng 5 tên lớp được phép truy vấn qua route param.
    // Route param đi thẳng vào switch bên dưới nên whitelist là chốt chặn
    // duy nhất ngăn client dò tên bảng khác trong CSDL (không phải SQL injection
    // vì EF Core dùng LINQ, nhưng vẫn phải chặn để không lộ dữ liệu ngoài phạm vi).
    private static readonly HashSet<string> AllowedLayers = new(StringComparer.Ordinal)
    {
        "heThongSanBay",
        "hethongDuongBay",
        "vungThongBaoBay",
        "LanhthoVN",
        "vungBien",
    };

    [HttpGet("{layerName}")]
    public async Task<ActionResult<FeatureCollection>> GetLayer(string layerName)
    {
        if (!AllowedLayers.Contains(layerName))
        {
            return NotFound();
        }

        var featureCollection = layerName switch
        {
            "heThongSanBay" => await ToFeatureCollectionAsync(db.HeThongSanBay, e => e.Geom),
            "hethongDuongBay" => await ToFeatureCollectionAsync(db.HethongDuongBay, e => e.Geom),
            "vungThongBaoBay" => await ToFeatureCollectionAsync(db.VungThongBaoBay, e => e.Geom),
            "LanhthoVN" => await ToFeatureCollectionAsync(db.LanhthoVn, e => e.Geom),
            "vungBien" => await ToFeatureCollectionAsync(db.VungBien, e => e.Geom),
            _ => new FeatureCollection(),
        };

        return Ok(featureCollection);
    }

    // Chuyển danh sách entity EF Core (Database First, mỗi bảng 1 model riêng)
    // thành 1 GeoJSON FeatureCollection dùng chung cho cả 5 lớp:
    // - geometry lấy qua geomSelector
    // - các cột còn lại (trừ cột geometry) tự động đưa vào thuộc tính (properties)
    //   của feature bằng reflection, khỏi phải liệt kê tay cột cho từng bảng.
    private static async Task<FeatureCollection> ToFeatureCollectionAsync<T>(
        IQueryable<T> query,
        Func<T, Geometry?> geomSelector) where T : class
    {
        var rows = await query.AsNoTracking().ToListAsync();

        var geometryProperty = typeof(T)
            .GetProperties()
            .First(p => typeof(Geometry).IsAssignableFrom(p.PropertyType));
        var attributeProperties = typeof(T)
            .GetProperties()
            .Where(p => p != geometryProperty)
            .ToArray();

        var featureCollection = new FeatureCollection();
        foreach (var row in rows)
        {
            var geometry = geomSelector(row);
            if (geometry is null)
            {
                continue;
            }

            var attributes = new AttributesTable();
            foreach (var property in attributeProperties)
            {
                attributes.Add(property.Name, property.GetValue(row));
            }

            featureCollection.Add(new Feature(geometry, attributes));

        }

        return featureCollection;
    }
}
