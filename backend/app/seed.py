from sqlalchemy import select

from app.core.security import get_password_hash
from app.models import Category, Resource, ResourceStatus, ResourceVisibility, User, UserRole
from app.services.participants import ensure_author_participant
from app.util_slug import slugify, unique_resource_slug


def seed_if_empty(db) -> None:
    if db.execute(select(User).limit(1)).scalar_one_or_none():
        return

    users_spec = [
        ("citoyen@demo.fr", "Alex Martin", "demo1234", UserRole.citizen),
        ("citoyen2@demo.fr", "Jordan Lee", "demo1234", UserRole.citizen),
        ("moderateur@demo.fr", "Sam Modo", "demo1234", UserRole.moderator),
        ("admin@demo.fr", "Pat Admin", "demo1234", UserRole.admin),
        ("super@demo.fr", "Super User", "demo1234", UserRole.super_admin),
    ]
    for email, name, pwd, role in users_spec:
        db.add(
            User(
                email=email,
                full_name=name,
                hashed_password=get_password_hash(pwd),
                role=role,
                is_verified=True,
            )
        )
    db.commit()

    cats = [
        ("Communication bienveillante", "communication", "Outils pour dialoguer sans violence."),
        ("Famille et parentalité", "famille", "Ressources autour des liens familiaux."),
        ("Bien-être au travail", "travail", "Relations professionnelles et charge mentale."),
    ]
    for name, slug, desc in cats:
        db.add(Category(name=name, slug=slug, description=desc))
    db.commit()

    author = db.execute(select(User).where(User.email == "citoyen@demo.fr")).scalar_one()
    cat_ids = [c.id for c in db.execute(select(Category)).scalars().all()]

    samples = [
        (
            "Écoute active : 5 gestes simples",
            "Résumé des attitudes qui favorisent une écoute de qualité.",
            "## Gestes\n- Reformuler\n- Maintenir le contact visuel\n- Poser des questions ouvertes",
            '["couple","amis"]',
            "fiche",
        ),
        (
            "Gérer un conflit sans monter sur ses grands chevaux",
            "Une méthode en 4 étapes pour désamorcer une tension.",
            "Respirer, nommer l'émotion, exprimer un besoin, proposer une piste.",
            '["famille","travail"]',
            "article",
        ),
        (
            "Rituel du soir en famille",
            "Idées courtes pour retrouver un moment de calme partagé.",
            "Lecture commune, gratitude du jour, préparation du lendemain.",
            '["famille"]',
            "activite",
        ),
    ]
    created_resources: list[Resource] = []
    for i, (title, summary, body, rel, rtype) in enumerate(samples):
        slug = unique_resource_slug(db, slugify(title))
        res = Resource(
            title=title,
            slug=slug,
            summary=summary,
            body=body,
            relation_types=rel,
            resource_type=rtype,
            visibility=ResourceVisibility.public,
            status=ResourceStatus.published,
            category_id=cat_ids[i % len(cat_ids)],
            author_id=author.id,
        )
        db.add(res)
        created_resources.append(res)
    db.commit()
    for res in created_resources:
        db.refresh(res)
        if res.resource_type in ("activite", "jeu", "activity"):
            ensure_author_participant(db, res)
