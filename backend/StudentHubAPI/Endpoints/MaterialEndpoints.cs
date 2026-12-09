using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.Mvc;
using StudentHubAPI.Handlers;
using StudentHubAPI.Models.Dtos;
using StudentHubAPI.Services;

namespace StudentHubAPI.Endpoints;

public static class MaterialEndpoints
{
    public static IEndpointRouteBuilder MapMaterialEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/courses/{courseId:int}/materials").RequireAuthorization();
        group.MapMaterialCommentEndpoints();

        group.MapGet("/", async (int courseId, ClaimsPrincipal user, MaterialHandler handler, CancellationToken ct) =>
        {
            var userId = AuthUserId.TryRead(user, out var uid) ? (int?)uid : null;
            var materials = await handler.GetMaterialsForCourseAsync(courseId, userId, ct);
            return Results.Ok(materials);
        });

        group.MapPost("/{materialId:int}/rate", async (
            int courseId,
            int materialId,
            RateMaterialRequest req,
            ClaimsPrincipal user,
            MaterialHandler dbHandler,
            CancellationToken ct) =>
        {
            if (!AuthUserId.TryRead(user, out var userId))
                return Results.Unauthorized();

            if (req.Rating is < 1 or > 5)
                return Results.BadRequest(new { message = "Ocena mora biti med 1 in 5 zvezdicami." });

            var material = await dbHandler.GetMaterialAsync(materialId, ct);
            if (material == null) return Results.NotFound(new { message = "Gradivo ne obstaja." });

            var summary = await dbHandler.RateMaterialAsync(materialId, userId, req.Rating, ct);
            return Results.Ok(summary);
        });

        group.MapPost("/", async (
            int courseId,
            [FromForm] string title,
            [FromForm] string? description,
            IFormFile file,
            ClaimsPrincipal user,
            MaterialHandler dbHandler,
            SupabaseStorageService storage,
            CancellationToken ct) =>
        {
            if (!AuthUserId.TryRead(user, out var userId))
                return Results.Unauthorized();

            if (file.Length == 0) return Results.BadRequest(new { message = "Datoteka je prazna." });
            if (file.ContentType != "application/pdf") return Results.BadRequest(new { message = "Dovoljene so samo PDF datoteke." });

            // Limit prevelikih datotek (npr. 15MB max)
            if (file.Length > 10 * 1024 * 1024) return Results.BadRequest(new { message = "Datoteka je prevelika (max 10MB)." });

            using var ms = new MemoryStream();
            await file.CopyToAsync(ms, ct);
            var fileBytes = ms.ToArray();

            var supabasePath = await storage.UploadFileAsync(file.FileName, fileBytes, ct);

            var material = await dbHandler.AddMaterialAsync(courseId, userId, title, description, file.FileName, supabasePath, ct);

            return Results.Ok(material);
        }).DisableAntiforgery(); // Potrebno za multipart/form-data upload

        group.MapGet("/{materialId:int}/download", async (int courseId, int materialId, MaterialHandler dbHandler, SupabaseStorageService storage, CancellationToken ct) =>
        {
            var material = await dbHandler.GetMaterialAsync(materialId, ct);
            if (material is null || !await dbHandler.BelongsToCourseSubjectAsync(material.PredmetId, courseId, ct))
                return Results.NotFound(new { message = "Gradivo ne obstaja." });

            var fileBytes = await storage.DownloadFileAsync(material.SupabasePath, ct);
            if (fileBytes is null) return Results.NotFound(new { message = "Datoteka ne obstaja na strežniku." });

            return Results.File(fileBytes, "application/pdf", material.ImeDatoteke);
        });

        group.MapDelete("/{materialId:int}", async (
            int courseId,
            int materialId,
            ClaimsPrincipal user,
            MaterialHandler dbHandler,
            ModerationHandler modHandler,
            SupabaseStorageService storage,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            if (!AuthUserId.TryRead(user, out var userId))
                return Results.Unauthorized();

            var material = await dbHandler.GetMaterialAsync(materialId, ct);
            if (material is null || !await dbHandler.BelongsToCourseSubjectAsync(material.PredmetId, courseId, ct))
                return Results.NotFound();

            var isAuthor = material.UporabnikId == userId;
            var isModerator = await modHandler.IsModeratorForCourseAsync(userId, courseId, ct);

            if (!isAuthor && !isModerator)
                return Results.Forbid();

            var logger = loggerFactory.CreateLogger("MaterialDeletion");
            if (!isAuthor && isModerator)
            {
                logger.LogInformation("Moderator {ModeratorId} izbrisal gradivo {MaterialId} uporabnika {AuthorId} v predmetu {CourseId}",
                    userId, materialId, material.UporabnikId, courseId);
            }

            await storage.DeleteFileAsync(material.SupabasePath, ct);
            await dbHandler.DeleteMaterialAsync(materialId, ct);

            return Results.NoContent();
        });

        return routes;
    }
}
