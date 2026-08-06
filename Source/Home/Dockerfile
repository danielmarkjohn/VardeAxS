# syntax=docker/dockerfile:1

# NOTHING IS COMPILED INSIDE THIS IMAGE, AND THAT IS THE POINT.
#
# `Source/Home/out` is a portable (RID-less, framework-dependent) `dotnet publish` produced on the
# CI runner — see the `publish-image` job in .github/workflows/publish.yml. The Vite bundle is
# already inside it: `yarn build` writes Source/Home/wwwroot, and `dotnet publish` carries that into
# out/wwwroot, which is what `app.UseStaticFiles()` / `app.MapFallbackToFile("/index.html")` in
# Program.cs serve. So the whole image is one file copy onto a runtime base.
#
# Why that matters: the publish workflow builds `platforms: linux/amd64,linux/arm64`, and the arm64
# leg runs under QEMU emulation on an amd64 runner. If this Dockerfile ran `dotnet publish` or
# `npm install && npm run build` (as the previous version did), that leg would be an *emulated
# compile* — tens of minutes, and a whole class of "works on amd64 only" failures. As a pure copy of
# architecture-neutral IL, it costs seconds. A home server may well be arm64 (a Raspberry Pi, an old
# Mac); an N100 box is amd64. Both legs are cheap only because of this.
#
# The build context is the REPOSITORY ROOT, not this directory — `COPY Source/Home/out` is named
# from the root. See /.dockerignore, and in particular its `!**/out/**/wwwroot` re-include, without
# which this COPY silently ships a backend with no UI.
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble

WORKDIR /app

# The .NET 8+ Linux images already default Kestrel to 8080 as a non-root port. Documented here for
# the reader; deploy/docker-compose.yml keeps this port on the private bridge network and lets Caddy
# be the only container that publishes anything to the host.
EXPOSE 8080

COPY Source/Home/out ./

# Second lock on the same door as the `appsettings.Development.json` line in /.dockerignore.
# Development settings are only *read* when ASPNETCORE_ENVIRONMENT=Development, so this file is
# usually harmless — but it is not harmless here. Source/Home/Program.cs deliberately skips the
# authorization fallback policy in the Development environment so the API stays explorable, which
# means an image that both carries dev settings and gets nudged into the Development environment
# serves every generated command and query anonymously. Two independent locks, because the failure
# is silent: the app starts, the UI works, and nothing is authenticated.
RUN rm -f appsettings.Development.json

# AssemblyName is `Home` (Source/Home/Home.csproj). The app is being renamed to Varde; when that
# happens this line, the COPY path above and the image name in deploy/docker-compose.yml all move
# together — see deploy/README.md.
ENTRYPOINT ["dotnet", "Home.dll"]
