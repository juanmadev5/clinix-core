using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace ClinixCore.Api.ModelBinding;

/// <summary>
/// Binds a query-string enum parameter through <see cref="WireFormatEnumModelBinder"/>. Keeps the
/// binding source as Query rather than the Custom source a plain <see cref="ModelBinderAttribute"/>
/// would report, so ApiExplorer/OpenAPI still describe it as an ordinary query parameter of the
/// enum's own schema.
/// </summary>
[AttributeUsage(AttributeTargets.Parameter)]
public sealed class FromQueryWireFormatEnumAttribute : ModelBinderAttribute
{
    public FromQueryWireFormatEnumAttribute()
        : base(typeof(WireFormatEnumModelBinder))
    {
        BindingSource = BindingSource.Query;
    }
}
