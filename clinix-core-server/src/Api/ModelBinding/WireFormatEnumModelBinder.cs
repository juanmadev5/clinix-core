using ClinixCore.Api.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace ClinixCore.Api.ModelBinding;

/// <summary>
/// Binds an enum (or nullable enum) from its snake_case wire name - the exact form the JSON
/// serializer emits and the OpenAPI document advertises (e.g. "in_progress") - which ASP.NET Core's
/// default enum binding rejects, since it only accepts the C# member name. Matching is
/// case-insensitive. An unrecognized value fails binding with a message listing every accepted wire
/// name and never echoing the rejected value back.
/// </summary>
public sealed class WireFormatEnumModelBinder : IModelBinder
{
    public Task BindModelAsync(ModelBindingContext bindingContext)
    {
        var valueProviderResult = bindingContext.ValueProvider.GetValue(bindingContext.ModelName);
        var rawValue = valueProviderResult.FirstValue;
        if (string.IsNullOrEmpty(rawValue))
        {
            return Task.CompletedTask;
        }

        bindingContext.ModelState.SetModelValue(bindingContext.ModelName, valueProviderResult);

        var enumType = Nullable.GetUnderlyingType(bindingContext.ModelType) ?? bindingContext.ModelType;
        var valuesByWireName = Enum.GetNames(enumType).ToDictionary(
            JsonWireFormatPolicy.NamingPolicy.ConvertName,
            memberName => Enum.Parse(enumType, memberName),
            StringComparer.OrdinalIgnoreCase);

        if (valuesByWireName.TryGetValue(rawValue, out var boundValue))
        {
            bindingContext.Result = ModelBindingResult.Success(boundValue);
            return Task.CompletedTask;
        }

        var acceptedWireNames = string.Join(", ", valuesByWireName.Keys);
        bindingContext.ModelState.TryAddModelError(bindingContext.ModelName, $"{bindingContext.ModelName} must be one of: {acceptedWireNames}");
        bindingContext.Result = ModelBindingResult.Failed();
        return Task.CompletedTask;
    }
}
