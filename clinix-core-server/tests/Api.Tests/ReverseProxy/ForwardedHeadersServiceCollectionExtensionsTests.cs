using ClinixCore.Api.ReverseProxy;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace ClinixCore.Api.Tests.ReverseProxy;

public sealed class ForwardedHeadersServiceCollectionExtensionsTests
{
    [Fact]
    public void Given_NoTrustedNetworksConfigured_When_ResolvingOptions_Then_ForwardedHeaderProcessingIsDisabled()
    {
        // Given
        var configuration = new ConfigurationBuilder().Build();
        var options = ConfigureForwardedHeaders(configuration);

        // When / Then - empty KnownIPNetworks/KnownProxies would otherwise skip the middleware's
        // own known-proxy check and trust every caller, so disabling processing outright is the
        // safe behavior being asserted here, not merely "nothing was added to the trust lists".
        Assert.Equal(ForwardedHeaders.None, options.ForwardedHeaders);
        Assert.Empty(options.KnownIPNetworks);
        Assert.Empty(options.KnownProxies);
    }

    [Fact]
    public void Given_OneTrustedNetworkConfigured_When_ResolvingOptions_Then_TrustsOnlyThatNetwork()
    {
        // Given
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ForwardedHeaders:TrustedNetworks:0"] = "172.28.0.0/16",
                ["ForwardedHeaders:ForwardLimit"] = "2"
            })
            .Build();

        // When
        var options = ConfigureForwardedHeaders(configuration);

        // Then
        Assert.Equal(
            ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost,
            options.ForwardedHeaders);
        Assert.Equal(2, options.ForwardLimit);
        Assert.Single(options.KnownIPNetworks);
        Assert.True(options.KnownIPNetworks[0].Contains(System.Net.IPAddress.Parse("172.28.5.1")));
        Assert.False(options.KnownIPNetworks[0].Contains(System.Net.IPAddress.Parse("10.0.0.1")));
    }

    [Fact]
    public void Given_AnInvalidTrustedNetwork_When_ResolvingOptions_Then_ThrowsInvalidOperationException()
    {
        // Given
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ForwardedHeaders:TrustedNetworks:0"] = "not-a-cidr-range"
            })
            .Build();

        // When
        var act = () => ConfigureForwardedHeaders(configuration);

        // Then
        Assert.Throws<InvalidOperationException>(act);
    }

    private static ForwardedHeadersOptions ConfigureForwardedHeaders(IConfiguration configuration)
    {
        var services = new ServiceCollection();
        services.AddConfiguredForwardedHeaders(configuration);

        using var serviceProvider = services.BuildServiceProvider();
        return serviceProvider.GetRequiredService<IOptions<ForwardedHeadersOptions>>().Value;
    }
}
