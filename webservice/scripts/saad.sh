# Sourced by the scripts of this folder, from the folder webservice: the Saad compiler, and how to build a program with it.
# SAAD_HOME is a checkout of Saad; without it, .saad is cloned at the commit of SAAD_COMMIT.

SAAD_HOME="${SAAD_HOME:-$PWD/.saad}"
COMMIT="$(cat SAAD_COMMIT)"

if [ ! -x "$SAAD_HOME/bin/saad" ] || { [ "$SAAD_HOME" = "$PWD/.saad" ] && [ "$(git -C "$SAAD_HOME" rev-parse HEAD 2>/dev/null)" != "$COMMIT" ]; }; then
    if [ "$SAAD_HOME" = "$PWD/.saad" ]; then
        [ -d .saad/.git ] || git clone --quiet https://github.com/jakobsaadbye/Saad.git .saad
        git -C .saad fetch --quiet origin "$COMMIT" && git -C .saad checkout --quiet "$COMMIT"
    fi
    SAAD_LLVM=0 bash "$SAAD_HOME/build.sh" > /dev/null
fi

# build_program <file.sd> <executable>
build_program() {
    mkdir -p build
    # --project .: a program in scripts/ can import the features of src/, e.g scripts/apiGenerator.sd
    "$SAAD_HOME/bin/saad" build "$1" --elf --project . --out "build/$(basename "$2").o" > build/compile.log 2>&1 || { cat build/compile.log; return 1; }
    bash "$SAAD_HOME/tools/linux/link.sh" "build/$(basename "$2").o" "$2"
}
