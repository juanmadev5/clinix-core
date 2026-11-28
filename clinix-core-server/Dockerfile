# Multi-stage build: the SDK image compiles/publishes the Api project, the much smaller ASP.NET
# Core runtime image is all the final, shipped image actually needs at run time.
# Pinned to the exact SDK/runtime patch versions this solution's own packages already target
# (see src/Api/ClinixCore.Api.csproj) rather than a floating major-version tag.
FROM mcr.microsoft.com/dotnet/sdk:10.0.404 AS build
WORKDIR /src

# Restoring from just the project files first (before the rest of the source) lets Docker cache
# this layer across rebuilds that only change source code, not dependencies.
COPY ClinixCore.sln .
COPY src/Domain/ClinixCore.Domain.csproj src/Domain/
COPY src/Application/ClinixCore.Application.csproj src/Application/
COPY src/Infrastructure/ClinixCore.Infrastructure.csproj src/Infrastructure/
COPY src/Api/ClinixCore.Api.csproj src/Api/
RUN dotnet restore src/Api/ClinixCore.Api.csproj

COPY src/ src/
RUN dotnet publish src/Api/ClinixCore.Api.csproj --configuration Release --no-restore --output /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0.15 AS final
WORKDIR /app
COPY --from=build /app/publish .

# The base image already listens on 8080 by default (ASPNETCORE_HTTP_PORTS, set by the official
# image) - EXPOSE only documents that for anyone reading this file, it doesn't change it. Running
# more than one replica (see docker-compose.yml) means ASPNETCORE_URLS/the published port are
# left to whatever each replica's own environment sets, never hardcoded here.
EXPOSE 8080

# Program.cs's Serilog file sink writes rolling logs under ./logs (relative to WORKDIR) and
# creates that directory itself on first write - it needs to already be owned by the non-root
# user below, since that user has no write access to the rest of /app (owned by root from the
# COPY above).
RUN mkdir -p logs && chown $APP_UID:$APP_UID logs

# mcr.microsoft.com/dotnet/aspnet already defines a non-root 'app' user/group at this UID (via
# APP_UID) but doesn't switch to it itself, so the final image still defaults to root unless this
# Dockerfile opts in explicitly.
USER $APP_UID

ENTRYPOINT ["dotnet", "ClinixCore.Api.dll"]
