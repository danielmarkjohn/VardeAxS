# Stage 1: Build React frontend
FROM node:23 AS frontend-build
WORKDIR /app/frontend
COPY package.json package-lock.json ./
RUN npm install
COPY . .
RUN npm run build

# Stage 2: Build .NET backend
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS backend-build
WORKDIR /app/backend
COPY ../HomeApp.sln ./
COPY . ./Home/
RUN dotnet restore "Home/Home.csproj"
RUN dotnet publish "Home/Home.csproj" -c Release -o out

# Stage 3: Combine frontend and backend
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app
COPY --from=backend-build /app/backend/out ./
COPY --from=frontend-build /app/frontend/dist ./wwwroot
ENV ASPNETCORE_URLS=http://+:80
EXPOSE 80
ENTRYPOINT ["dotnet", "Home.dll"]
