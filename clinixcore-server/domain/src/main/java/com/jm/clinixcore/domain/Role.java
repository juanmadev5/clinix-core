package com.jm.clinixcore.domain;

/**
 * The six roles ClinixCore supports, per docs/PROJECT.md section 2. Persisted/transmitted by
 * name, never ordinal.
 */
public enum Role {
    SYS_ADMIN,
    ADMIN,
    MEDIC,
    SPECIAL,
    RECEPTION,
    DISPLAY
}
