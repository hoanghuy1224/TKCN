using System.Runtime.CompilerServices;

// Cho phép project test truy cập các thành viên `internal` (vd: GeoCalculator.BufferLineToPolygon)
// để unit test trực tiếp bước buffer mà không cần đi qua toàn bộ pipeline có DB.
[assembly: InternalsVisibleTo("TKCN.Api.Tests")]
