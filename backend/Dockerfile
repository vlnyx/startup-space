FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY StartupSpace.sln ./
COPY src/StartupSpace.Domain/*.csproj src/StartupSpace.Domain/
COPY src/StartupSpace.Application/*.csproj src/StartupSpace.Application/
COPY src/StartupSpace.Infrastructure/*.csproj src/StartupSpace.Infrastructure/
COPY src/StartupSpace.Api/*.csproj src/StartupSpace.Api/

RUN dotnet restore src/StartupSpace.Api/StartupSpace.Api.csproj

COPY src/ src/
RUN dotnet publish src/StartupSpace.Api/StartupSpace.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/publish .
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENTRYPOINT ["dotnet", "StartupSpace.Api.dll"]