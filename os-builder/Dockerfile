FROM debian:bookworm

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    bash \
    ca-certificates \
    curl \
    debootstrap \
    dosfstools \
    e2fsprogs \
    fdisk \
    gdisk \
    git \
    gnupg \
    grub-efi-arm64-bin \
    librsvg2-bin \
    mtools \
    parted \
    python3 \
    qemu-user-static \
    rsync \
    squashfs-tools \
    systemd-container \
    udev \
    util-linux \
    xorriso \
    xz-utils \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /builder
COPY . /builder

RUN chmod +x /builder/build.sh \
    /builder/build-image.sh \
    /builder/chroot/*.sh \
    /builder/scripts/*.sh \
    /builder/assets/bin/*.sh \
    /builder/assets/minecraft/setup-minecraft-arm64.sh \
    /builder/bharat-store/bharat-store-helper.sh

ENTRYPOINT ["/builder/build.sh"]
