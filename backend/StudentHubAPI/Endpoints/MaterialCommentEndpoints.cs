using System.Security.Claims;
using StudentHubAPI.Handlers;
using StudentHubAPI.Models.Dtos;
using StudentHubAPI.Services;

namespace StudentHubAPI.Endpoints;

public static class MaterialCommentEndpoints
{
    public static void MapMaterialCommentEndpoints(this RouteGroupBuilder materials)
    {
        var group = materials.MapGroup("/{materialId:int}/comments");

        group.MapGet("", async (int courseId, int materialId, ClaimsPrincipal user,
            MaterialHandler materials, MaterialCommentHandler comments, CancellationToken ct) =>
        {
            if (!AuthUserId.TryRead(user, out var userId))
                return Results.Unauthorized();

            if (!await CanAccessMaterialAsync(materials, courseId, materialId, ct))
                return Results.NotFound();

            return Results.Ok(await comments.ListAsync(materialId, userId, ct));
        });

        group.MapPost("", async (int courseId, int materialId, CreateMaterialCommentRequest request, ClaimsPrincipal user,
            MaterialHandler materials, MaterialCommentHandler comments, CancellationToken ct) =>
        {
            if (!AuthUserId.TryRead(user, out var userId))
                return Results.Unauthorized();

            if (!await CanAccessMaterialAsync(materials, courseId, materialId, ct))
                return Results.NotFound();

            var error = MaterialCommentHandler.ValidationError(request.Text);
            if (error is not null)
                return Results.BadRequest(new { message = error });

            var comment = await comments.AddAsync(materialId, userId, request.Text!, ct);
            return comment is null
                ? Results.NotFound()
                : Results.Json(comment, statusCode: StatusCodes.Status201Created);
        });

        group.MapDelete("/{commentId:int}", async (int courseId, int materialId, int commentId, ClaimsPrincipal user,
            MaterialHandler materials, MaterialCommentHandler comments, CancellationToken ct) =>
        {
            if (!AuthUserId.TryRead(user, out var userId))
                return Results.Unauthorized();

            if (!await CanAccessMaterialAsync(materials, courseId, materialId, ct))
                return Results.NotFound();

            return (await comments.DeleteAsync(materialId, commentId, userId, ct)) switch
            {
                MaterialCommentDeletion.Deleted => Results.NoContent(),
                MaterialCommentDeletion.Forbidden => Results.Forbid(),
                _ => Results.NotFound()
            };
        });
    }

    private static async Task<bool> CanAccessMaterialAsync(MaterialHandler materials, int courseId, int materialId, CancellationToken ct)
    {
        var material = await materials.GetMaterialAsync(materialId, ct);
        return material is not null && await materials.BelongsToCourseSubjectAsync(material.PredmetId, courseId, ct);
    }
}
