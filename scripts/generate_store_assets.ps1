Add-Type -AssemblyName System.Drawing

$repoRoot = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $repoRoot 'store_assets'
$defaultIcon = Join-Path $outDir 'icon_512x512.png'
$legacySrcIcon = 'C:\Users\Eggwi\.gemini\antigravity-ide\brain\cc802198-b661-4998-a962-a2ee6ef8c997\play_store_icon_1793636630846.jpg'
$srcIcon = if (Test-Path $defaultIcon) { $defaultIcon } else { $legacySrcIcon }

if (!(Test-Path $srcIcon)) {
    throw "Source icon not found at '$srcIcon'."
}

function Resize-And-Save {
    param(
        [string]$SourcePath,
        [string]$DestinationPath,
        [int]$TargetWidth,
        [int]$TargetHeight
    )
    $srcImg = [System.Drawing.Image]::FromFile($SourcePath)
    $dstBmp = New-Object System.Drawing.Bitmap($TargetWidth, $TargetHeight, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($dstBmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.DrawImage($srcImg, 0, 0, $TargetWidth, $TargetHeight)
    $g.Dispose()
    $srcImg.Dispose()
    $dstBmp.Save($DestinationPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dstBmp.Dispose()
}

function New-RoundedPath {
    param([float]$X, [float]$Y, [float]$W, [float]$H, [float]$Radius)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $Radius * 2.0
    $path.AddArc($X, $Y, $d, $d, 180, 90)
    $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
    $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
    $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function Get-SunburstColor {
    param([float]$Dx, [float]$Dy, [float]$MaxR)
    $dist = [Math]::Sqrt(($Dx * $Dx) + ($Dy * $Dy))
    $t = [Math]::Min(1.0, $dist / [Math]::Max(1.0, $MaxR))
    $angle = [Math]::Atan2($Dy, $Dx)
    # 18 warm orange-yellow-red comic rays matching store_assets/icon_512x512.png
    $rayWave = 0.5 + 0.5 * [Math]::Sin($angle * 18.0)
    $centerR = 253; $centerG = 196; $centerB = 72
    $outerOrangeR = 250; $outerOrangeG = 92; $outerOrangeB = 56
    $outerGoldR = 253; $outerGoldG = 148; $outerGoldB = 54
    $edgeR = $outerOrangeR + ($outerGoldR - $outerOrangeR) * $rayWave
    $edgeG = $outerOrangeG + ($outerGoldG - $outerOrangeG) * $rayWave
    $edgeB = $outerOrangeB + ($outerGoldB - $outerOrangeB) * $rayWave
    $r = [int][Math]::Round($centerR + ($edgeR - $centerR) * [Math]::Pow($t, 0.72))
    $g = [int][Math]::Round($centerG + ($edgeG - $centerG) * [Math]::Pow($t, 0.72))
    $b = [int][Math]::Round($centerB + ($edgeB - $centerB) * [Math]::Pow($t, 0.72))
    return [System.Drawing.Color]::FromArgb(255, $r, $g, $b)
}

function Save-AdaptiveLayerPair {
    param(
        [System.Drawing.Bitmap]$SrcBmp,
        [string]$BgPath,
        [string]$FgPath,
        [int]$Size
    )
    $bgBmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $fgBmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

    $srcW = $SrcBmp.Width
    $srcH = $SrcBmp.Height
    $half = ($Size - 1) * 0.5
    # 70% scale places crown + bean comfortably inside Android's 66dp-72dp safe zone on all shapes
    $fgScale = 0.70
    $fgHalf = $half * $fgScale

    for ($y = 0; $y -lt $Size; $y++) {
        $dy = $y - $half
        for ($x = 0; $x -lt $Size; $x++) {
            $dx = $x - $half
            $bgColor = Get-SunburstColor -Dx $dx -Dy $dy -MaxR ($half * 1.15)
            $bgBmp.SetPixel($x, $y, $bgColor)

            $u = ($dx / $fgHalf) * 0.5 + 0.5
            $v = ($dy / $fgHalf) * 0.5 + 0.5
            if ($u -ge 0.0 -and $u -le 1.0 -and $v -ge 0.0 -and $v -le 1.0) {
                $fx = [Math]::Max(0, [Math]::Min($srcW - 1, [int][Math]::Round($u * ($srcW - 1))))
                $fy = [Math]::Max(0, [Math]::Min($srcH - 1, [int][Math]::Round($v * ($srcH - 1))))
                $c = $SrcBmp.GetPixel($fx, $fy)
                # Feather the outer square/radial edge smoothly into the sunburst background
                $boxDist = [Math]::Max([Math]::Abs($dx), [Math]::Abs($dy)) / $fgHalf
                $radDist = [Math]::Sqrt(($dx * $dx) + ($dy * $dy)) / ($fgHalf * 1.15)
                $edgeDist = [Math]::Max($boxDist, $radDist)
                $alpha = 255
                if ($edgeDist -gt 0.76) {
                    $t = [Math]::Max(0.0, [Math]::Min(1.0, ($edgeDist - 0.76) / 0.24))
                    $s = $t * $t * (3.0 - 2.0 * $t)
                    $alpha = [int][Math]::Round(255.0 * (1.0 - $s))
                }
                $fgBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B))
            } else {
                $fgBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
            }
        }
    }

    $bgBmp.Save($BgPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $fgBmp.Save($FgPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bgBmp.Dispose()
    $fgBmp.Dispose()
}

function Save-RoundIcon {
    param([System.Drawing.Bitmap]$SrcBmp, [string]$DestPath, [int]$Size)
    $dst = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $srcW = $SrcBmp.Width
    $srcH = $SrcBmp.Height
    $half = ($Size - 1) * 0.5
    $fgHalf = $half * 0.90

    for ($y = 0; $y -lt $Size; $y++) {
        $dy = $y - $half
        for ($x = 0; $x -lt $Size; $x++) {
            $dx = $x - $half
            $rDist = [Math]::Sqrt(($dx * $dx) + ($dy * $dy)) / $half
            if ($rDist -gt 1.0) {
                $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
                continue
            }
            $edgeAlpha = if ($rDist -gt 0.96) { [int][Math]::Round(255.0 * (1.0 - ($rDist - 0.96) / 0.04)) } else { 255 }
            $bgC = Get-SunburstColor -Dx $dx -Dy $dy -MaxR $half

            $u = ($dx / $fgHalf) * 0.5 + 0.5
            $v = ($dy / $fgHalf) * 0.5 + 0.5
            if ($u -ge 0.0 -and $u -le 1.0 -and $v -ge 0.0 -and $v -le 1.0) {
                $fx = [Math]::Max(0, [Math]::Min($srcW - 1, [int][Math]::Round($u * ($srcW - 1))))
                $fy = [Math]::Max(0, [Math]::Min($srcH - 1, [int][Math]::Round($v * ($srcH - 1))))
                $c = $SrcBmp.GetPixel($fx, $fy)
                $boxDist = [Math]::Max([Math]::Abs($dx), [Math]::Abs($dy)) / $fgHalf
                $radDist = [Math]::Sqrt(($dx * $dx) + ($dy * $dy)) / ($fgHalf * 1.08)
                $edgeDist = [Math]::Max($boxDist, $radDist)
                $blend = 1.0
                if ($edgeDist -gt 0.72) {
                    $t = [Math]::Max(0.0, [Math]::Min(1.0, ($edgeDist - 0.72) / 0.28))
                    $blend = 1.0 - ($t * $t * (3.0 - 2.0 * $t))
                }
                $rr = [int][Math]::Round($bgC.R + ($c.R - $bgC.R) * $blend)
                $gg = [int][Math]::Round($bgC.G + ($c.G - $bgC.G) * $blend)
                $bb = [int][Math]::Round($bgC.B + ($c.B - $bgC.B) * $blend)
                $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($edgeAlpha, $rr, $gg, $bb))
            } else {
                $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($edgeAlpha, $bgC.R, $bgC.G, $bgC.B))
            }
        }
    }
    $dst.Save($DestPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Dispose()
}

function Save-Splash {
    param([System.Drawing.Bitmap]$SrcBmp, [string]$DestPath, [int]$Width, [int]$Height)
    $dst = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::FromArgb(255, 5, 5, 12)) # #05050c matching capacitor.config.json

    $badgeSize = [Math]::Round([Math]::Min($Width, $Height) * 0.34)
    $bx = ($Width - $badgeSize) * 0.5
    $by = ($Height - $badgeSize) * 0.5
    $radius = $badgeSize * 0.22

    # Warm glow behind badge
    $glowSize = $badgeSize * 1.45
    $gx = ($Width - $glowSize) * 0.5
    $gy = ($Height - $glowSize) * 0.5
    $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
    $gp.AddEllipse($gx, $gy, $glowSize, $glowSize)
    $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush($gp)
    $pgb.CenterColor = [System.Drawing.Color]::FromArgb(115, 251, 146, 60)
    $pgb.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 5, 5, 12))
    $g.FillPath($pgb, $gp)
    $pgb.Dispose()
    $gp.Dispose()

    $roundPath = New-RoundedPath -X $bx -Y $by -W $badgeSize -H $badgeSize -Radius $radius
    $g.SetClip($roundPath)
    $g.DrawImage($SrcBmp, $bx, $by, $badgeSize, $badgeSize)
    $g.ResetClip()

    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 0, 0, 0), [Math]::Max(2.0, $badgeSize * 0.035))
    $g.DrawPath($pen, $roundPath)
    $pen.Dispose()
    $roundPath.Dispose()
    $g.Dispose()
    $dst.Save($DestPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Dispose()
}

# 1. Web PWA Icons
$publicDir = Join-Path $repoRoot 'public'
Resize-And-Save -SourcePath $srcIcon -DestinationPath (Join-Path $publicDir 'icon-512.png') -TargetWidth 512 -TargetHeight 512
Resize-And-Save -SourcePath $srcIcon -DestinationPath (Join-Path $publicDir 'icon-192.png') -TargetWidth 192 -TargetHeight 192

# 2. Android Native Legacy + Adaptive Icons
$srcBmp = [System.Drawing.Bitmap]::FromFile($srcIcon)
$resDir = Join-Path $repoRoot 'android\app\src\main\res'
$densities = @(
    @{ Name = 'mipmap-mdpi'; Legacy = 48; Adaptive = 108 },
    @{ Name = 'mipmap-hdpi'; Legacy = 72; Adaptive = 162 },
    @{ Name = 'mipmap-xhdpi'; Legacy = 96; Adaptive = 216 },
    @{ Name = 'mipmap-xxhdpi'; Legacy = 144; Adaptive = 324 },
    @{ Name = 'mipmap-xxxhdpi'; Legacy = 192; Adaptive = 432 }
)

foreach ($d in $densities) {
    $folder = Join-Path $resDir $d.Name
    if (Test-Path $folder) {
        Resize-And-Save -SourcePath $srcIcon -DestinationPath (Join-Path $folder 'ic_launcher.png') -TargetWidth $d.Legacy -TargetHeight $d.Legacy
        Save-RoundIcon -SrcBmp $srcBmp -DestPath (Join-Path $folder 'ic_launcher_round.png') -Size $d.Legacy
        Save-AdaptiveLayerPair -SrcBmp $srcBmp `
            -BgPath (Join-Path $folder 'ic_launcher_background.png') `
            -FgPath (Join-Path $folder 'ic_launcher_foreground.png') `
            -Size $d.Adaptive
    }
}

# 3. Android Splash Screens (replace Capacitor logo splashes)
$splashes = @(
    @{ Folder = 'drawable'; W = 480; H = 320 },
    @{ Folder = 'drawable-land-mdpi'; W = 480; H = 320 },
    @{ Folder = 'drawable-land-hdpi'; W = 800; H = 480 },
    @{ Folder = 'drawable-land-xhdpi'; W = 1280; H = 720 },
    @{ Folder = 'drawable-land-xxhdpi'; W = 1600; H = 960 },
    @{ Folder = 'drawable-land-xxxhdpi'; W = 1920; H = 1280 },
    @{ Folder = 'drawable-port-mdpi'; W = 320; H = 480 },
    @{ Folder = 'drawable-port-hdpi'; W = 480; H = 800 },
    @{ Folder = 'drawable-port-xhdpi'; W = 720; H = 1280 },
    @{ Folder = 'drawable-port-xxhdpi'; W = 960; H = 1600 },
    @{ Folder = 'drawable-port-xxxhdpi'; W = 1280; H = 1920 }
)

foreach ($sp in $splashes) {
    $folder = Join-Path $resDir $sp.Folder
    if (Test-Path $folder) {
        Save-Splash -SrcBmp $srcBmp -DestPath (Join-Path $folder 'splash.png') -Width $sp.W -Height $sp.H
    }
}

$srcBmp.Dispose()
Write-Output "Generated Web PWA icons, Android legacy/adaptive mipmaps, and branded splash screens from '$srcIcon'!"
