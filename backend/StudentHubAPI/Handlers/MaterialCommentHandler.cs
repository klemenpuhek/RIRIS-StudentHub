using System.Text;
using Dapper;
using StudentHubAPI.Data;
using StudentHubAPI.Models.Dtos;

namespace StudentHubAPI.Handlers;

public enum MaterialCommentDeletion
{
    NotFound,
    Forbidden,
    Deleted
}

public sealed class MaterialCommentHandler(IDbConnectionFactory connections)
{
    private const string CanDeleteComment = """
        (k.uporabnik_id = @UserId OR EXISTS (
            SELECT 1 FROM moderator_predmet mp
            WHERE mp.uporabnik_id = @UserId AND mp.predmet_id = g.predmet_id
        ))
        """;

    public static string? ValidationError(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return "Vnesite besedilo komentarja.";

        if (text.Contains('\0'))
            return "Komentar vsebuje nedovoljen znak.";

        return text.EnumerateRunes().Count() > 512
            ? "Komentar lahko vsebuje največ 512 znakov."
            : null;
    }

    public async Task<IEnumerable<MaterialCommentDto>> ListAsync(int materialId, int userId, CancellationToken ct)
    {
        using var connection = await connections.CreateOpenConnectionAsync(ct);
        var query = $"""
            SELECT k.id AS Id, k.besedilo AS Text, k.uporabnik_id AS AuthorId, u.ime AS AuthorName,
                   k.ustvarjeno_dne AS CreatedAt, {CanDeleteComment} AS CanDelete
            FROM komentar_gradiva k
            JOIN gradivo g ON g.id = k.gradivo_id
            JOIN uporabnik u ON u.id = k.uporabnik_id
            WHERE k.gradivo_id = @MaterialId
            ORDER BY k.ustvarjeno_dne, k.id
            """;

        return await connection.QueryAsync<MaterialCommentDto>(
            new CommandDefinition(query, new { MaterialId = materialId, UserId = userId }, cancellationToken: ct));
    }

    public async Task<MaterialCommentDto?> AddAsync(int materialId, int userId, string text, CancellationToken ct)
    {
        using var connection = await connections.CreateOpenConnectionAsync(ct);
        const string query = """
            WITH added AS (
                INSERT INTO komentar_gradiva (gradivo_id, uporabnik_id, besedilo)
                SELECT g.id, @UserId, @Text
                FROM gradivo g
                WHERE g.id = @MaterialId
                FOR KEY SHARE
                RETURNING id, uporabnik_id, besedilo, ustvarjeno_dne
            )
            SELECT k.id AS Id, k.besedilo AS Text, k.uporabnik_id AS AuthorId, u.ime AS AuthorName,
                   k.ustvarjeno_dne AS CreatedAt, TRUE AS CanDelete
            FROM added k
            JOIN uporabnik u ON u.id = k.uporabnik_id
            """;

        return await connection.QuerySingleOrDefaultAsync<MaterialCommentDto>(
            new CommandDefinition(query, new { MaterialId = materialId, UserId = userId, Text = text }, cancellationToken: ct));
    }

    public async Task<MaterialCommentDeletion> DeleteAsync(int materialId, int commentId, int userId, CancellationToken ct)
    {
        using var connection = await connections.CreateOpenConnectionAsync(ct);
        var query = $"""
            WITH target AS (
                SELECT k.id, {CanDeleteComment} AS can_delete
                FROM komentar_gradiva k
                JOIN gradivo g ON g.id = k.gradivo_id
                WHERE k.gradivo_id = @MaterialId AND k.id = @CommentId
            ), deleted AS (
                DELETE FROM komentar_gradiva k
                USING target
                WHERE k.id = target.id AND k.gradivo_id = @MaterialId AND target.can_delete
                RETURNING k.id
            )
            SELECT CASE
                WHEN EXISTS (SELECT 1 FROM deleted) THEN @Deleted
                WHEN EXISTS (SELECT 1 FROM target WHERE NOT can_delete) THEN @Forbidden
                ELSE @NotFound
            END
            """;

        var result = await connection.ExecuteScalarAsync<int>(new CommandDefinition(query, new
        {
            MaterialId = materialId,
            CommentId = commentId,
            UserId = userId,
            Deleted = (int)MaterialCommentDeletion.Deleted,
            Forbidden = (int)MaterialCommentDeletion.Forbidden,
            NotFound = (int)MaterialCommentDeletion.NotFound
        }, cancellationToken: ct));

        return (MaterialCommentDeletion)result;
    }
}
